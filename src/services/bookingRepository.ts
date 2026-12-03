import { Booking, BookingStatus } from '../types/booking';
import {
  supabase,
  isSupabaseConfigured,
  formatSupabaseError,
  isSchemaMissing,
  isSchemaMissingError,
  setSchemaMissing,
} from './supabaseClient';
import { DbBooking } from '../types/database';
import { ALL_TOURS } from '../data/toursData';
import { bookingRateLimiter } from '../lib/security';
import { findOrCreateAuthoritativeCustomer } from './platformConsistency';
import { recordActivity } from './crmService';
import { publishAutomationEvent } from './communicationService';
import { generateLocalBookingReference, isValidBookingReference, resolveBookingTourIdentifier, shouldUseLocalBookingCache } from '../lib/bookingIdentifiers';
import { recordVisitorEvent } from './visitorAnalyticsService';

const isDevelopmentBuild = Boolean((import.meta as any).env?.DEV);

// Generated PostgREST RPC types do not express SQL NULLability for scalar
// function parameters. These values are intentionally NULL when absent; the
// underlying SQL RPCs explicitly handle NULL for these optional booking fields.
const nullableRpcText = (value: string | null | undefined): string => value as string;


export interface IBookingRepository {
  createBooking(booking: Booking): Promise<Booking>;
  getBooking(bookingReference: string): Promise<Booking | null>;
  findBooking(bookingReference: string, emailOrPhone: string): Promise<Booking | null>;
  getBookingsByEmail(email: string): Promise<Booking[]>;
  updateBooking(booking: Booking): Promise<Booking>;
  cancelBooking(bookingReference: string, reason: string, verification: string): Promise<Booking | null>;
  resolveBookingCancellation(bookingReference: string, decision: 'approve' | 'reject', reason?: string): Promise<Booking | null>;
  listBookings(filters?: { status?: string; limit?: number; date?: string }): Promise<Booking[]>;
}

export function generateBookingReference(bookingDate: string | Date = new Date()): string {
  return generateLocalBookingReference(bookingDate);
}

export function validateBookingPayload(booking: Booking): { isValid: boolean; error?: string } {
  if (!isValidBookingReference(booking.bookingReference)) {
    return { isValid: false, error: 'Invalid booking reference format. Use AWE-YYYYMMDD-123456; previously issued references remain supported.' };
  }
  if (!booking.customer || !booking.customer.email || !booking.customer.email.includes('@')) {
    return { isValid: false, error: 'A valid customer email address is required.' };
  }
  if (!booking.customer.firstName || booking.customer.firstName.trim().length === 0) {
    return { isValid: false, error: 'Customer first name is required.' };
  }
  if (!booking.guests || booking.guests.adults < 1) {
    return { isValid: false, error: 'At least one adult passenger is required.' };
  }
  if (!booking.date || isNaN(new Date(booking.date).getTime())) {
    return { isValid: false, error: 'A valid excursion departure date is required.' };
  }
  return { isValid: true };
}

const SEED_BOOKINGS: Booking[] = [];

class SupabaseBookingRepository implements IBookingRepository {
  private localKey = 'rse_bookings_cache';

  private getLocalBookings(): Booking[] {
    try {
      const data = localStorage.getItem(this.localKey);
      if (data) {
        return JSON.parse(data);
      }
    } catch {
      // ignore
    }
    return [];
  }

  private saveLocalBookings(bookings: Booking[]): void {
    try {
      localStorage.setItem(this.localKey, JSON.stringify(bookings));
    } catch {
      // ignore
    }
  }

  private static inFlightRefs = new Set<string>();

  async createBooking(booking: Booking): Promise<Booking> {
    const validation = validateBookingPayload(booking);
    if (!validation.isValid) {
      throw new Error(validation.error || 'Invalid booking details provided.');
    }

    // Validate passenger counts with integer and range discipline
    if (booking.guests.adults < 1) {
      throw new Error('At least one adult passenger is required.');
    }
    if ((booking.guests.children || 0) < 0 || (booking.guests.infants || 0) < 0) {
      throw new Error('Passenger counts cannot be negative.');
    }

    const adults = booking.guests?.adults;
    const children = booking.guests?.children ?? 0;
    const infants = booking.guests?.infants ?? 0;

    if (typeof adults !== 'number' || !Number.isInteger(adults) || adults < 1) {
      throw new Error('Reservations require at least 1 adult passenger (positive whole number).');
    }
    if (adults > 100) {
      throw new Error('Maximum allowed adult passenger quantity per reservation is 100.');
    }
    if (typeof children !== 'number' || !Number.isInteger(children) || children < 0) {
      throw new Error('Child passenger count must be a non-negative whole number (0 or greater).');
    }
    if (children > 100) {
      throw new Error('Maximum allowed child passenger quantity per reservation is 100.');
    }
    if (typeof infants !== 'number' || !Number.isInteger(infants) || infants < 0) {
      throw new Error('Infant passenger count must be a non-negative whole number (0 or greater).');
    }
    if (infants > 50) {
      throw new Error('Maximum allowed infant passenger quantity per reservation is 50.');
    }

    // Validate booking date is not in the past
    const bookingDateObj = new Date(booking.date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (isNaN(bookingDateObj.getTime()) || bookingDateObj < today) {
      throw new Error('Excursion departure date cannot be in the past.');
    }

    // Genuine request idempotency token: unique per booking submission intent
    const idempotencyKey = booking.idempotencyKey || `idem_${booking.bookingReference}`;
    booking.idempotencyKey = idempotencyKey;
    const dedupeKey = idempotencyKey;

    if (SupabaseBookingRepository.inFlightRefs.has(dedupeKey)) {
      throw new Error('A reservation request with this transaction key is currently being processed. Please wait.');
    }
    SupabaseBookingRepository.inFlightRefs.add(dedupeKey);

    const limit = bookingRateLimiter.check();
    if (limit.isLocked) {
      SupabaseBookingRepository.inFlightRefs.delete(idempotencyKey);
      throw new Error(`Too many reservation requests submitted. Please wait ${limit.remainingSeconds} seconds before trying again.`);
    }

    const bookingDateStr = booking.date ? booking.date.split('T')[0] : '';

    if (!isSupabaseConfigured()) {
      // Never report a production reservation as successful when no authoritative
      // database is configured. Browser-only bookings are permitted only in local
      // development, where they are explicitly non-production test data.
      if (!import.meta.env.DEV) {
        SupabaseBookingRepository.inFlightRefs.delete(idempotencyKey);
        throw new Error('The reservation service is temporarily unavailable. Please try again later or contact our booking team.');
      }

      const newBooking: Booking = {
        ...booking,
        bookingId: booking.bookingId || `dev_bk_${Date.now()}`,
        status: booking.status || 'pending',
        paymentStatus: booking.paymentStatus || 'pending',
        createdAt: new Date().toISOString(),
      };
      const local = this.getLocalBookings();
      this.saveLocalBookings([newBooking, ...local.filter((b) => b.bookingReference !== newBooking.bookingReference)]);
      SupabaseBookingRepository.inFlightRefs.delete(idempotencyKey);
      return newBooking;
    }

    try {
      if (!booking.departureId) {
        throw new Error('Please select a confirmed departure time before completing this booking.');
      }

      // Authoritative path: atomically reserve the exact selected departure slot.
      // Pricing, capacity locking, passenger manifests, extras, idempotency and audit logging
      // are handled in the database transaction.
      const { data: atomicRes, error: rpcErr } = await supabase.rpc('create_booking_atomic_with_departure', {
        p_tour_identifier: resolveBookingTourIdentifier(booking.tourId, booking.tourSlug),
        p_booking_date: bookingDateStr,
        p_adult_count: adults,
        p_child_count: children,
        p_infant_count: infants,
        p_customer_first_name: booking.customer.firstName.trim(),
        p_customer_last_name: booking.customer.lastName.trim(),
        p_customer_email: booking.customer.email.trim().toLowerCase(),
        p_customer_phone: `${booking.customer.countryCode || ''} ${booking.customer.phoneNumber || ''}`.trim(),
        p_customer_country: booking.customer.country || 'International',
        p_customer_hotel: nullableRpcText(booking.customer.hotelName || booking.pickup.hotelName || null),
        p_pickup_location_id: nullableRpcText(booking.pickup.locationId || null),
        p_pickup_room_number: nullableRpcText(booking.pickup.roomNumber || null),
        p_coupon_code: nullableRpcText(booking.couponCode?.trim() || null),
        p_extras: (booking.extras || []).map((e: any) => ({
          id: e.id || e.extraId || '',
          name: e.name,
          quantity: e.quantity || 1,
        })),
        p_payment_method: booking.paymentMethod || 'pay_at_pickup',
        p_special_requests: nullableRpcText(booking.customer.specialRequests || null),
        p_idempotency_key: idempotencyKey,
        p_tour_language: booking.tourLanguage || 'English',
        p_customer_locale: booking.customerLocale || 'en',
        p_departure_id: booking.departureId,
      });

      if (!rpcErr && atomicRes && typeof atomicRes === 'object') {
        const res = atomicRes as any;
        if (res.success === false) {
          throw new Error(res.error || 'Failed to complete reservation due to capacity or validation error.');
        }

        // Authoritative reservation confirmed
        booking.bookingId = res.bookingId || booking.bookingId;
        booking.bookingReference = res.bookingReference || booking.bookingReference;
        booking.status = (res.status as any) || 'pending';
        booking.paymentStatus = (res.paymentStatus as any) || 'pending';
        if (res.totalEur !== undefined && res.totalEur !== null) {
          booking.pricing.totalEur = Number(res.totalEur);
          booking.pricing.formattedTotal = `€${Number(res.totalEur).toFixed(2)}`;
        }
        if (res.discountEur !== undefined && res.discountEur !== null) {
          booking.pricing.discountEur = Number(res.discountEur);
        }
        if (res.subtotalEur !== undefined && res.subtotalEur !== null) {
          booking.pricing.subtotalEur = Number(res.subtotalEur);
          booking.pricing.formattedSubtotal = `€${Number(res.subtotalEur).toFixed(2)}`;
        }
        if (res.extrasTotalEur !== undefined && res.extrasTotalEur !== null) {
          booking.pricing.extrasSubtotalEur = Number(res.extrasTotalEur);
        }

        // Only commit to local state cache after authoritative database transaction succeeds
        const currentLocal = this.getLocalBookings();
        const updatedLocal = [booking, ...currentLocal.filter((b) => b.bookingReference !== booking.bookingReference)];
        this.saveLocalBookings(updatedLocal);

        return booking;
      }

      // Authoritative reservation pipeline: create_booking_atomic is the sole booking route.
      // Reject any attempt to perform uncoordinated direct client-side table writes.
      if (rpcErr) {
        throw new Error(rpcErr.message || 'The reservation system encountered an error. Please try again.');
      }

      throw new Error('Unexpected response received from reservation service. Please verify your booking status.');
    } catch (err: any) {
      console.error('Failed to create booking in Supabase:', err);
      throw new Error(err.message || 'Unable to register excursion booking in database. Please verify your details.');
    } finally {
      SupabaseBookingRepository.inFlightRefs.delete(dedupeKey);
    }
  }

  async getBooking(bookingReference: string): Promise<Booking | null> {
    const cleanRef = bookingReference.trim().toUpperCase();
    if (!cleanRef) return null;

    if (isSupabaseConfigured()) {
      const { data, error } = await supabase
        .from('bookings')
        .select(`
          *,
          tours (*),
          customers (*),
          booking_extras (*),
          departures (start_time,end_time)
        `)
        .eq('booking_reference', cleanRef)
        .maybeSingle();

      if (error) throw new Error(formatSupabaseError(error));
      if (!data) return null;
      return this.mapDbToBooking(data);
    }

    if (!isDevelopmentBuild) {
      throw new Error('Supabase is not configured; booking records cannot be loaded in production.');
    }

    const local = this.getLocalBookings();
    return local.find((booking) => booking.bookingReference === cleanRef) || null;
  }

  async findBooking(bookingReference: string, emailOrPhone: string): Promise<Booking | null> {
    void recordVisitorEvent({ event_name: 'booking_lookup', page_path: '/my-booking' })
      .catch((error) => console.warn('Booking lookup analytics event was not recorded:', error));
    const cleanRef = (bookingReference || '').trim().toUpperCase();
    const cleanContact = (emailOrPhone || '').trim();
    if (!cleanRef) return null;

    if (isSupabaseConfigured()) {
      try {
        if (cleanContact) {
          const { data: rpcRes, error: rpcErr } = await supabase.rpc('lookup_booking_secure', {
            p_reference: cleanRef,
            p_verification: cleanContact,
          });
          const rawBooking = (rpcRes && typeof rpcRes === 'object')
            ? ((rpcRes as any).booking || ((rpcRes as any).bookingReference ? rpcRes : null))
            : null;

          if (!rpcErr && rawBooking && rawBooking.bookingReference) {
            return this.mapSecureBookingToBooking(rawBooking);
          }
        }

        const { data: { user }, error: authError } = await supabase.auth.getUser();
        if (authError) throw new Error(formatSupabaseError(authError));
        if (!user) return null;

        const { data, error } = await supabase
          .from('bookings')
          .select(`
            *,
            tours (*),
            customers (*),
            booking_extras (*),
            departures (start_time,end_time)
          `)
          .eq('booking_reference', cleanRef)
          .maybeSingle();

        if (error) throw new Error(formatSupabaseError(error));
        if (!data) return null;

        if (cleanContact) {
          const customerEmail = (data.customers?.email || '').trim().toLowerCase();
          const queryLower = cleanContact.toLowerCase();
          const emailMatch = customerEmail === queryLower;
          const customerDigits = (data.customers?.phone || '').replace(/\D/g, '');
          const queryDigits = cleanContact.replace(/\D/g, '');
          const phoneMatch = queryDigits.length >= 8 && customerDigits.length >= 8 && customerDigits === queryDigits;
          if (!emailMatch && !phoneMatch) return null;
        } else {
          const { data: profile, error: profileError } = await supabase
            .from('profiles')
            .select('role')
            .eq('id', user.id)
            .maybeSingle();
          if (profileError) throw new Error(formatSupabaseError(profileError));
          const isStaff = profile?.role === 'admin' || profile?.role === 'super_admin' ||
            profile?.role === 'manager' || profile?.role === 'staff';
          if (!isStaff && data.user_id !== user.id) return null;
        }

        return this.mapDbToBooking(data);
      } catch (err) {
        console.error('Supabase findBooking error:', err);
        throw err instanceof Error ? err : new Error(formatSupabaseError(err));
      }
    }

    if (!isDevelopmentBuild) {
      throw new Error('Supabase is not configured; secure booking lookup is unavailable in production.');
    }

    const booking = await this.getBooking(cleanRef);
    if (!booking || !cleanContact) return null;

    const queryLower = cleanContact.toLowerCase();
    const emailMatch = booking.customer.email.trim().toLowerCase() === queryLower;
    const customerDigits = (booking.customer.phoneNumber || '').replace(/\D/g, '');
    const queryDigits = cleanContact.replace(/\D/g, '');
    const phoneMatch = queryDigits.length >= 8 && customerDigits.length >= 8 && customerDigits === queryDigits;
    return emailMatch || phoneMatch ? booking : null;
  }

  async getBookingsByEmail(email: string): Promise<Booking[]> {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) return [];

    if (!isSupabaseConfigured()) {
      if (!isDevelopmentBuild) throw new Error('Supabase is not configured; customer bookings cannot be loaded in production.');
      return this.getLocalBookings().filter((booking) => booking.customer.email.toLowerCase() === cleanEmail);
    }

    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError) throw new Error(formatSupabaseError(authError));
    if (!user) return [];

    const isOwnEmail = (user.email || '').toLowerCase() === cleanEmail;
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .maybeSingle();
    if (profileError) throw new Error(formatSupabaseError(profileError));

    const isStaff = profile?.role === 'admin' || profile?.role === 'super_admin' ||
      profile?.role === 'manager' || profile?.role === 'staff';
    if (!isOwnEmail && !isStaff) return [];

    const { data, error } = await supabase
      .from('bookings')
      .select(`
        *,
        tours (*),
        customers!inner (*),
        booking_extras (*),
        departures (start_time,end_time)
      `)
      .eq('customers.email', cleanEmail)
      .order('created_at', { ascending: false });

    if (error) {
      if (!isOwnEmail) throw new Error(formatSupabaseError(error));
      const { data: byUserId, error: userQueryError } = await supabase
        .from('bookings')
        .select(`
          *,
          tours (*),
          customers (*),
          booking_extras (*),
          departures (start_time,end_time)
        `)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
      if (userQueryError) throw new Error(formatSupabaseError(userQueryError));
      return (byUserId || []).map((row: any) => this.mapDbToBooking(row));
    }

    if ((!data || data.length === 0) && isOwnEmail) {
      const { data: byUserId, error: userQueryError } = await supabase
        .from('bookings')
        .select(`
          *,
          tours (*),
          customers (*),
          booking_extras (*),
          departures (start_time,end_time)
        `)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
      if (userQueryError) throw new Error(formatSupabaseError(userQueryError));
      return (byUserId || []).map((row: any) => this.mapDbToBooking(row));
    }

    return (data || []).map((row: any) => this.mapDbToBooking(row));
  }

  async updateBooking(booking: Booking): Promise<Booking> {
    if (booking.status === 'cancelled') {
      throw new Error('Bookings must be cancelled through the authorized cancellation approval workflow.');
    }

    const supabaseConfigured = isSupabaseConfigured();
    if (!supabaseConfigured && !isDevelopmentBuild) {
      throw new Error('The reservation service is temporarily unavailable. Booking changes were not saved.');
    }

    // Payment status is derived from the financial ledger. Booking edits must never
    // write it directly, even when the caller passes a modified Booking object.
    let savedBooking = booking;
    if (supabaseConfigured) {
      try {
        const { data, error } = await supabase
          .from('bookings')
          .update({
            status: booking.status,
            pickup_hotel_name: booking.pickup.hotelName,
            pickup_room_number: booking.pickup.roomNumber,
            special_requests: booking.customer.specialRequests,
            updated_at: new Date().toISOString(),
          })
          .eq('booking_reference', booking.bookingReference)
          .select('payment_status')
          .maybeSingle();

        if (error) {
          throw new Error(formatSupabaseError(error));
        }
        if (!data) {
          throw new Error('Booking was not found or the update was not confirmed.');
        }
        savedBooking = {
          ...booking,
          paymentStatus: (data.payment_status || 'pending') as Booking['paymentStatus'],
        };
      } catch (err) {
        console.error('Update booking Supabase error:', err);
        throw err;
      }
    }

    // Update the browser cache only after the authoritative write succeeds, or
    // in the explicit development sandbox when Supabase is intentionally absent.
    const local = this.getLocalBookings().map((item) =>
      item.bookingReference === savedBooking.bookingReference ? savedBooking : item
    );
    this.saveLocalBookings(local);

    // CRM Activity Timeline
    try {
      await recordActivity({
        customerId: savedBooking.customerId,
        bookingId: savedBooking.bookingId || savedBooking.bookingReference,
        eventType: 'booking_updated',
        title: `Booking Updated: ${savedBooking.bookingReference}`,
        description: `Status: ${savedBooking.status}. Payment status: ${savedBooking.paymentStatus}. Hotel: ${savedBooking.pickup.hotelName || 'Direct Arrival'}.`,
        actor: 'Staff Dispatch',
        metadata: {
          bookingReference: savedBooking.bookingReference,
          status: savedBooking.status,
          paymentStatus: savedBooking.paymentStatus,
        },
      });
    } catch {}

    // Automation Event
    try {
      await publishAutomationEvent(
        'booking.updated',
        {
          bookingReference: savedBooking.bookingReference,
          status: savedBooking.status,
          paymentStatus: savedBooking.paymentStatus,
          date: savedBooking.date,
          tourTitle: savedBooking.tourTitle,
        },
        'booking',
        savedBooking.bookingId || savedBooking.bookingReference
      );
    } catch {}

    return savedBooking;
  }

  async cancelBooking(bookingReference: string, reason: string, verification: string): Promise<Booking | null> {
    if (!isSupabaseConfigured() && !isDevelopmentBuild) {
      throw new Error('The cancellation service is temporarily unavailable.');
    }
    if (!verification?.trim()) {
      throw new Error('The booking email address or full phone number is required to verify a cancellation request.');
    }

    const existing = await this.findBooking(bookingReference, verification);
    if (!existing) return null;

    if (isSupabaseConfigured()) {
      const { data, error } = await supabase.rpc('request_booking_cancellation_secure', {
        p_reference: bookingReference.trim().toUpperCase(),
        p_verification: verification.trim(),
        p_reason: reason.trim().slice(0, 500),
      });
      if (error) throw new Error(formatSupabaseError(error));
      if (!data || (data as any).success !== true) {
        throw new Error((data as any)?.error || 'The cancellation request could not be verified.');
      }
    } else if (!import.meta.env.DEV) {
      throw new Error('The cancellation service is temporarily unavailable.');
    }

    void recordVisitorEvent({ event_name: 'booking_cancellation_requested', page_path: '/my-booking', event_data: { outcome: 'submitted' } });
    const updated: Booking = {
      ...existing,
      status: 'cancellation_requested',
      cancellationReason: reason,
      cancellationRequestedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      timeline: [
        ...(existing.timeline || []),
        {
          id: `ev-${Date.now()}`,
          timestamp: new Date().toISOString(),
          title: 'Cancellation Requested',
          description: reason,
          type: 'cancellation',
        },
      ],
    };

    const local = this.getLocalBookings().map((item) =>
      item.bookingReference === bookingReference ? updated : item
    );
    this.saveLocalBookings(local);

    try {
      await recordActivity({
        customerId: existing.customerId,
        bookingId: existing.bookingId || existing.bookingReference,
        eventType: 'cancellation',
        title: `Cancellation Request: ${bookingReference}`,
        description: reason || 'Customer requested reservation cancellation.',
        actor: 'Customer Support',
        metadata: { bookingReference, reason, tourTitle: existing.tourTitle },
      });
    } catch {}



    return updated;
  }

  async resolveBookingCancellation(
    bookingReference: string,
    decision: 'approve' | 'reject',
    reason?: string
  ): Promise<Booking | null> {
    if (!isSupabaseConfigured() && !import.meta.env.DEV) {
      throw new Error('The cancellation service is temporarily unavailable.');
    }

    const existing = await this.getBooking(bookingReference);
    if (!existing) return null;

    let resolvedStatus = decision === 'approve' ? 'cancelled' : (existing.status === 'cancellation_requested' ? 'confirmed' : existing.status);
    if (isSupabaseConfigured()) {
      const { data, error } = await supabase.rpc('admin_resolve_booking_cancellation', {
        p_reference: bookingReference.trim().toUpperCase(),
        p_decision: decision,
        p_reason: reason?.trim().slice(0, 500),
      });
      if (error) throw new Error(formatSupabaseError(error));
      if (!data || (data as any).success !== true) {
        throw new Error((data as any)?.error || 'The cancellation decision could not be processed.');
      }
      resolvedStatus = (data as any).status || resolvedStatus;
    }
    const updated: Booking = {
      ...existing,
      status: resolvedStatus,
      cancellationReason: reason || existing.cancellationReason,
      cancellationRequestedAt: undefined,
      updatedAt: new Date().toISOString(),
    };
    const local = this.getLocalBookings().map((item) =>
      item.bookingReference === bookingReference ? updated : item
    );
    this.saveLocalBookings(local);
    return updated;
  }

  async getAdminBookingDetails(bookingReference: string): Promise<Booking | null> {
    if (!isSupabaseConfigured()) {
      throw new Error('The booking database is unavailable. Passenger details were not loaded.');
    }
    const cleanReference = bookingReference.trim().toUpperCase();
    if (!cleanReference) return null;

    const { data, error } = await supabase
      .from('bookings')
      .select(`
        *,
        tours (*),
        customers (*),
        booking_extras (*),
        booking_passengers (*),
        departures (start_time,end_time)
      `)
      .eq('booking_reference', cleanReference)
      .maybeSingle();

    if (error) throw new Error(formatSupabaseError(error));
    return data ? this.mapDbToBooking(data) : null;
  }

  async listBookings(filters?: { status?: string; limit?: number; date?: string }): Promise<Booking[]> {
    if (filters?.date && !/^\d{4}-\d{2}-\d{2}$/.test(filters.date)) {
      throw new Error('A valid booking date is required.');
    }
    const supabaseConfigured = isSupabaseConfigured();
    const schemaMissing = isSchemaMissing();

    if (shouldUseLocalBookingCache(isDevelopmentBuild, supabaseConfigured, schemaMissing)) {
      const local = this.getLocalBookings();
      const filtered = local.filter((booking) =>
        (!filters?.status || filters.status === 'all' || booking.status === filters.status) &&
        (!filters?.date || booking.date?.split('T')[0] === filters.date)
      );
      return filters?.limit ? filtered.slice(0, filters.limit) : filtered;
    }

    // A production admin list must never silently show stale browser cache data
    // or turn a failed query into a misleading empty state.
    if (!supabaseConfigured || schemaMissing) {
      throw new Error('The booking database is unavailable. No booking data was loaded.');
    }

    const requestedLimit = filters?.limit ? Math.max(1, filters.limit) : undefined;
    const pageSize = Math.min(requestedLimit || 500, 500);
    const results: Booking[] = [];
    let offset = 0;

    try {
      while (true) {
        let query = supabase
          .from('bookings')
          .select(`
            *,
            tours (*),
            customers (*),
            booking_extras (*),
            departures (start_time,end_time)
          `)
          .order('created_at', { ascending: false })
          .order('id', { ascending: false })
          .range(offset, offset + pageSize - 1);

        if (filters?.status && filters.status !== 'all') {
          query = query.eq('status', filters.status);
        }
        if (filters?.date) {
          query = query.eq('booking_date', filters.date);
        }

        const { data, error } = await query;
        if (error) {
          if (isSchemaMissingError(error)) setSchemaMissing(true);
          throw new Error(formatSupabaseError(error));
        }

        const page = data || [];
        results.push(...page.map((row: any) => this.mapDbToBooking(row)));

        if ((requestedLimit && results.length >= requestedLimit) || page.length < pageSize) break;
        offset += pageSize;
      }

      return results;
    } catch (err) {
      if (isSchemaMissingError(err)) setSchemaMissing(true);
      throw err instanceof Error ? err : new Error('Failed to load bookings from the database.');
    }
  }

  private mapDbToBooking(data: any): Booking {
    const tour = data.tours || {};
    const customer = data.customers || {};
    const extras = data.booking_extras || [];
    const tourImg = tour.primary_image || (tour.tour_images && tour.tour_images[0]?.image_url) || '';
    const tourDest = tour.destination || (tour.destinations && tour.destinations.name) || 'Hurghada';

    return {
      bookingId: data.id,
      bookingKind: data.booking_kind === 'exclusive' ? 'exclusive' : 'standard',
      exclusiveDepartureId: data.exclusive_departure_id || undefined,
      bookingReference: data.booking_reference,
      tourId: data.tour_id,
      tourSlug: tour.slug || 'orange-bay-island-snorkeling',
      tourTitle: tour.title || 'Selected tour',
      tourImage: tourImg || 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=80',
      tourDestination: tourDest,
      tourDuration: tour.duration || (tour.duration_hours ? `${tour.duration_hours} Hours` : 'Full Day'),
      tourLanguage: data.tour_language || undefined,
      customerLocale: data.customer_locale || customer.preferred_locale || 'en',
      date: data.booking_date,
      departureId: data.departure_id || undefined,
      departureTime: data.departures?.start_time || data.departure_time || undefined,
      guests: {
        adults: data.adult_count || 1,
        children: data.child_count || 0,
        infants: data.infant_count || 0,
      },
      passengers: (data.booking_passengers || []).map((passenger: any) => ({
        id: passenger.id,
        fullName: passenger.full_name || 'Passenger',
        passengerType: passenger.passenger_type || 'adult',
        nationality: passenger.nationality || null,
        isLeadPassenger: Boolean(passenger.is_lead_passenger ?? passenger.is_lead),
        dateOfBirth: passenger.date_of_birth || null,
        gender: passenger.gender || null,
        phone: passenger.phone || null,
        specialRequests: passenger.special_requests || null,
        pickupLocation: passenger.pickup_location || null,
      })),
      pickup: {
        locationId: data.pickup_location_id || 'hurghada',
        locationName: data.pickup_hotel_name || 'Hurghada Hotels',
        area: 'Hurghada Coastal Area',
        feeEur: 0,
        hotelName: data.pickup_hotel_name || customer.hotel || 'Hotel Lobby',
        roomNumber: data.pickup_room_number || '',
      },
      extras: extras.map((ex: any) => ({
        extraId: ex.id,
        name: ex.name,
        priceEur: Number(ex.unit_price),
        pricingType: ex.pricing_type as any,
        quantity: ex.quantity,
        amountEur: Number(ex.total_price),
      })),
      pricing: {
        basePricePerAdultEur: Number(data.unit_price_adult) > 0
          ? Number(data.unit_price_adult)
          : String(tour.tour_type || '').toLowerCase() === 'private' ? 0 : Number(tour.price) || 0,
        basePricePerChildEur: Number(data.unit_price_child) > 0
          ? Number(data.unit_price_child)
          : String(tour.tour_type || '').toLowerCase() === 'private' ? 0 : Number(tour.child_price) || 0,
        adultSubtotalEur: (data.adult_count || 1) * (Number(data.unit_price_adult) > 0
          ? Number(data.unit_price_adult)
          : String(tour.tour_type || '').toLowerCase() === 'private' ? 0 : Number(tour.price) || 0),
        childSubtotalEur: (data.child_count || 0) * (Number(data.unit_price_child) > 0
          ? Number(data.unit_price_child)
          : String(tour.tour_type || '').toLowerCase() === 'private' ? 0 : Number(tour.child_price) || 0),
        infantSubtotalEur: 0,
        pickupSubtotalEur: 0,
        pickupFeePerPersonEur: 0,
        extrasSubtotalEur: Number(data.extras_total) || 0,
        extrasBreakdown: extras.map((ex: any) => ({
          extraId: ex.id,
          name: ex.name,
          amountEur: Number(ex.total_price),
          pricingType: ex.pricing_type,
          quantity: ex.quantity,
        })),
        discountEur: Number(data.discount) || 0,
        subtotalEur: Number(data.subtotal) || 0,
        totalEur: Number(data.total) || 0,
        currency: data.currency || 'EUR',
        formattedTotal: `${data.currency || 'EUR'} ${Number(data.total).toFixed(2)}`,
        formattedSubtotal: `€${Number(data.subtotal).toFixed(2)}`,
      },
      customer: {
        firstName: customer.first_name || 'Guest',
        lastName: customer.last_name || '',
        email: customer.email || '',
        countryCode: customer.country_code || '',
        phoneNumber: customer.phone || '',
        country: customer.country || 'International',
        whatsappNumber: customer.whatsapp || customer.phone || '',
        hotelName: data.pickup_hotel_name || customer.hotel,
        roomNumber: data.pickup_room_number,
        specialRequests: data.special_requests || '',
      },
      paymentMethod: data.payment_method || 'pay_at_pickup',
      paymentStatus: data.payment_status || 'pending',
      status: data.status || 'pending',
      bookingStatus: data.status || 'pending',
      cancellationReason: data.cancellation_reason,
      createdAt: data.created_at || new Date().toISOString(),
      updatedAt: data.updated_at || new Date().toISOString(),
      timeline: [
        {
          id: 'ev-1',
          timestamp: data.created_at || new Date().toISOString(),
          title: 'Booking Confirmed',
          description: 'Reservation registered in Supabase database.',
          type: 'created',
        },
      ],
    };
  }

  private mapSecureBookingToBooking(sec: any): Booking {
    const tour = sec.tour || {};
    const customer = sec.customer || {};
    const guests = sec.guests || {};
    const pickup = sec.pickup || {};
    const pricing = sec.pricing || {};
    const extras = sec.extras || [];

    return {
      bookingId: sec.bookingReference,
      bookingReference: sec.bookingReference,
      tourId: tour.id || '',
      tourSlug: tour.slug || 'orange-bay-island-snorkeling',
      tourTitle: tour.title || 'Selected tour',
      tourImage: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=80',
      tourDestination: tour.destination || 'Hurghada',
      tourDuration: tour.duration || 'Full Day (approx. 7 hours)',
      tourLanguage: sec.tourLanguage || undefined,
      date: sec.bookingDate,
      departureId: sec.departureId || sec.departure?.id || undefined,
      departureTime: sec.departureTime || sec.departure?.startTime || sec.departure?.start_time || undefined,
      guests: {
        adults: guests.adults || 1,
        children: guests.children || 0,
        infants: guests.infants || 0,
      },
      pickup: {
        locationId: 'hurghada',
        locationName: 'Hurghada Hotels',
        area: 'Hurghada Coastal Area',
        feeEur: 0,
        hotelName: pickup.hotelName || 'Hotel Lobby',
        roomNumber: pickup.roomNumber || '',
      },
      extras: extras.map((ex: any, idx: number) => ({
        extraId: `extra-${idx}`,
        name: ex.name,
        priceEur: Number(ex.unitPrice) || 0,
        pricingType: (ex.pricingType || 'per_booking') as any,
        quantity: ex.quantity || 1,
        amountEur: Number(ex.totalPrice) || 0,
      })),
      pricing: {
        basePricePerAdultEur: Number(pricing.basePricePerAdultEur) || 0,
        basePricePerChildEur: Number(pricing.basePricePerChildEur) || 0,
        adultSubtotalEur: (Number(pricing.basePricePerAdultEur) || 0) * (Number(guests.adults) || 0),
        childSubtotalEur: (Number(pricing.basePricePerChildEur) || 0) * (Number(guests.children) || 0),
        infantSubtotalEur: 0,
        pickupSubtotalEur: 0,
        pickupFeePerPersonEur: 0,
        extrasSubtotalEur: Number(pricing.extrasTotal) || 0,
        extrasBreakdown: extras.map((ex: any, idx: number) => ({
          extraId: `extra-${idx}`,
          name: ex.name,
          amountEur: Number(ex.totalPrice) || 0,
          pricingType: (ex.pricingType || 'per_booking') as any,
          quantity: ex.quantity || 1,
        })),
        discountEur: Number(pricing.discount) || 0,
        subtotalEur: Number(pricing.subtotal) || 0,
        totalEur: Number(pricing.total) || 0,
        formattedTotal: pricing.formattedTotal || `€${Number(pricing.total || 0).toFixed(2)}`,
        formattedSubtotal: `€${Number(pricing.subtotal || 0).toFixed(2)}`,
      },
      customer: {
        firstName: customer.firstName || 'Guest',
        lastName: customer.lastName || '',
        email: customer.emailMasked || '',
        countryCode: '',
        phoneNumber: customer.phoneMasked || '',
        country: customer.country || 'International',
        whatsappNumber: customer.phoneMasked || '',
        hotelName: pickup.hotelName || '',
        roomNumber: pickup.roomNumber || '',
        specialRequests: sec.specialRequests || '',
      },
      paymentMethod: sec.paymentMethod || 'pay_at_pickup',
      paymentStatus: sec.paymentStatus || 'pending',
      status: sec.status || 'confirmed',
      bookingStatus: sec.status || 'confirmed',
      createdAt: sec.createdAt || new Date().toISOString(),
      updatedAt: sec.createdAt || new Date().toISOString(),
      timeline: [
        {
          id: 'ev-1',
          timestamp: sec.createdAt || new Date().toISOString(),
          title: 'Booking Confirmed',
          description: 'Reservation retrieved via secure verified lookup.',
          type: 'created',
        },
      ],
    };
  }
}

export const bookingRepository = new SupabaseBookingRepository();
