import { supabase, isSupabaseConfigured, formatSupabaseError } from './supabaseClient';
import {
  DbVessel,
  DbGuide,
  DbWeatherBulletin,
  DbTourAvailability,
  TablesInsert,
  TablesUpdate,
} from '../types/database';
import {
  OperationalDeparture,
  OperationalStatus,
  DepartureStatus,
  PickupScheduleItem,
  PickupStatus,
  PassengerManifestItem,
  AvailabilitySlot,
  OperationalAssignment,
  AssignmentConflict,
  DepartureEntity,
  WeatherInfo,
  UnassignedLegacyBooking,
} from '../types/operations';
import { bookingRepository } from './bookingRepository';
import { getPublishedTours } from './tourService';


// PostgREST's generated RPC argument types do not encode SQL NULLability for
// scalar parameters. Use this only for parameters whose SQL function explicitly
// treats NULL as an allowed "not supplied" value.
const nullableRpcText = (value: string | null | undefined): string => value as string;

// Local storage keys for offline/fallback caching only
const LOCAL_VESSELS_KEY = 'rse_ops_vessels';
const LOCAL_GUIDES_KEY = 'rse_ops_guides';
const LOCAL_WEATHER_KEY = 'rse_ops_weather';
const LOCAL_DEPARTURES_KEY = 'rse_ops_departures';
const LOCAL_PICKUPS_KEY = 'rse_ops_pickups';
const LOCAL_MANIFEST_PASSENGERS_KEY = 'rse_ops_manifest_passengers';

// Initial maritime fleet (fallback seed)
const INITIAL_VESSELS: DbVessel[] = [
  {
    id: 'c0000001-0000-0000-0000-000000000001',
    name: 'M/Y Red Sea Star VIP',
    vessel_type: 'motor_yacht',
    registration_number: 'HUR-8841-VIP',
    port_marina: 'Hurghada Marina',
    passenger_capacity: 45,
    crew_capacity: 5,
    year_built: 2021,
    safety_inspection_expiry: '2027-04-15',
    amenities: ['Air Conditioning', 'Sundeck with loungers', 'VIP Dining Saloon', 'Snorkel Gear Deck', 'Freshwater Showers'],
    is_active: true,
    status: 'active',
    maintenance_notes: 'Monthly engine check completed.',
    next_maintenance: '2026-11-15',
    next_maintenance_date: '2026-11-15',
    crew: 'Captain Tarek + 3 Marine Crew',
    created_at: '2026-01-10T08:00:00Z',
    updated_at: '2026-01-10T08:00:00Z',
  },
  {
    id: 'c0000001-0000-0000-0000-000000000002',
    name: 'Dolphin Express II',
    vessel_type: 'speedboat',
    registration_number: 'HUR-3209-SPD',
    port_marina: 'Hurghada Marina',
    passenger_capacity: 12,
    crew_capacity: 2,
    year_built: 2023,
    safety_inspection_expiry: '2027-08-20',
    amenities: ['Twin 300HP Yamaha Engines', 'Bluetooth Marine Audio', 'Canopy Shade', 'Safety Life Vests'],
    is_active: true,
    status: 'active',
    maintenance_notes: 'Hull cleaned and inspected.',
    next_maintenance: '2026-12-01',
    next_maintenance_date: '2026-12-01',
    crew: 'Captain Farouk + 1 Deckhand',
    created_at: '2026-02-15T09:00:00Z',
    updated_at: '2026-02-15T09:00:00Z',
  },
  {
    id: 'c0000001-0000-0000-0000-000000000003',
    name: 'Blue Horizon Catamaran',
    vessel_type: 'catamaran',
    registration_number: 'ELG-5512-CAT',
    port_marina: 'Abu Tig Marina, El Gouna',
    passenger_capacity: 35,
    crew_capacity: 4,
    year_built: 2020,
    safety_inspection_expiry: '2027-06-01',
    amenities: ['Trampoline Netting', 'Full Bar', 'Sound System', 'Snorkeling Platform', 'Shaded Cockpit'],
    is_active: true,
    status: 'active',
    maintenance_notes: 'Sails inspected; rigging verified.',
    next_maintenance: '2026-11-20',
    next_maintenance_date: '2026-11-20',
    crew: 'Captain Nabil + 2 Stewards',
    created_at: '2026-03-01T10:00:00Z',
    updated_at: '2026-03-01T10:00:00Z',
  },
  {
    id: 'c0000001-0000-0000-0000-000000000004',
    name: 'Submarine Coral Explorer',
    vessel_type: 'semi_submarine',
    registration_number: 'MAK-1104-SUB',
    port_marina: 'Makadi Bay Jetty',
    passenger_capacity: 30,
    crew_capacity: 3,
    year_built: 2022,
    safety_inspection_expiry: '2027-05-10',
    amenities: ['Panoramic Underwater Windows', 'Reef Identification Charts', 'Air-Conditioned Observation Hull'],
    is_active: true,
    status: 'active',
    maintenance_notes: 'Sub-surface glass seals certified watertight.',
    next_maintenance: '2026-12-10',
    next_maintenance_date: '2026-12-10',
    crew: 'Captain Hossam + 1 Marine Biologist',
    created_at: '2026-03-10T11:00:00Z',
    updated_at: '2026-03-10T11:00:00Z',
  },
  {
    id: 'c0000001-0000-0000-0000-000000000005',
    name: 'Red Sea Explorer (Drydock)',
    vessel_type: 'motor_yacht',
    registration_number: 'HUR-9901-DRY',
    port_marina: 'Hurghada Shipyard',
    passenger_capacity: 40,
    crew_capacity: 4,
    year_built: 2018,
    safety_inspection_expiry: '2026-06-01',
    amenities: ['Life Vests'],
    is_active: false,
    status: 'maintenance',
    maintenance_notes: 'Scheduled drydock overhaul and hull repainting.',
    next_maintenance: '2026-11-30',
    next_maintenance_date: '2026-11-30',
    crew: 'Shipyard Team',
    created_at: '2026-01-01T08:00:00Z',
    updated_at: '2026-01-01T08:00:00Z',
  },
];

// Initial operational staff profiles (fallback seed)
const INITIAL_GUIDES: DbGuide[] = [
  {
    id: 'd0000001-0000-0000-0000-000000000001',
    full_name: 'Captain Tarek Mansour',
    role: 'captain',
    languages: ['Arabic', 'English', 'German'],
    phone: '+20 100 456 7891',
    email: '',
    license_number: 'EGY-MAR-MASTER-8842',
    rating: 4.95,
    is_active: true,
    availability_status: 'available',
    notes: 'Senior Yacht Master with 15+ years Red Sea navigation.',
    created_at: '2026-01-05T08:00:00Z',
    updated_at: '2026-01-05T08:00:00Z',
  },
  {
    id: 'd0000001-0000-0000-0000-000000000002',
    full_name: 'Captain Farouk El-Sayed',
    role: 'captain',
    languages: ['Arabic', 'English', 'Russian'],
    phone: '+20 100 123 4567',
    email: '',
    license_number: 'EGY-MAR-MASTER-7210',
    rating: 5.0,
    is_active: true,
    availability_status: 'available',
    notes: 'Speedboat and marine rescue certified.',
    created_at: '2026-01-05T08:00:00Z',
    updated_at: '2026-01-05T08:00:00Z',
  },
  {
    id: 'd0000001-0000-0000-0000-000000000003',
    full_name: 'Youssef Al-Bahr',
    role: 'dive_master',
    languages: ['English', 'German', 'French', 'Arabic'],
    phone: '+20 111 889 9001',
    email: '',
    license_number: 'PADI-DM-491023',
    rating: 4.9,
    is_active: true,
    availability_status: 'available',
    notes: 'PADI Master Scuba Diver Trainer; reef conservation expert.',
    created_at: '2026-01-12T09:00:00Z',
    updated_at: '2026-01-12T09:00:00Z',
  },
  {
    id: 'd0000001-0000-0000-0000-000000000004',
    full_name: 'Mona Zaki',
    role: 'guide',
    languages: ['English', 'Italian', 'Russian', 'Arabic'],
    phone: '+20 102 334 5566',
    email: '',
    license_number: 'EGY-TOUR-GUIDE-3391',
    rating: 4.98,
    is_active: true,
    availability_status: 'available',
    notes: 'Ministry of Tourism licensed guide; Egyptology specialist.',
    created_at: '2026-01-15T10:00:00Z',
    updated_at: '2026-01-15T10:00:00Z',
  },
  {
    id: 'd0000001-0000-0000-0000-000000000005',
    full_name: 'Mahmoud Hassan',
    role: 'driver',
    languages: ['Arabic', 'English'],
    phone: '+20 101 223 4455',
    email: '',
    license_number: 'EGY-COMM-DRV-4412',
    rating: 4.92,
    is_active: true,
    availability_status: 'available',
    notes: 'Air-conditioned Mercedes Sprinter VIP transfer driver.',
    created_at: '2026-01-20T10:00:00Z',
    updated_at: '2026-01-20T10:00:00Z',
  },
  {
    id: 'd0000001-0000-0000-0000-000000000006',
    full_name: 'Karim Bedouin',
    role: 'crew',
    languages: ['Arabic', 'English', 'German'],
    phone: '+20 122 778 9911',
    email: '',
    license_number: 'EGY-MAR-CREW-0981',
    rating: 4.88,
    is_active: true,
    availability_status: 'available',
    notes: 'Marine deckhand and first aid responder.',
    created_at: '2026-02-01T11:00:00Z',
    updated_at: '2026-02-01T11:00:00Z',
  },
];

// Helper storage cache with headless memory fallback
const memoryStore = new Map<string, string>();

function getLocal<T>(key: string, defaultValue: T): T {
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(key);
      if (raw !== null && raw !== undefined) {
        return JSON.parse(raw);
      }
    }
  } catch {
    // fallback to memoryStore
  }
  const mem = memoryStore.get(key);
  return mem ? JSON.parse(mem) : defaultValue;
}

function setLocal<T>(key: string, data: T): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(key, JSON.stringify(data));
      return;
    }
  } catch {
    // fallback to memoryStore
  }
  memoryStore.set(key, JSON.stringify(data));
}

// ==============================================================================
// 1. DEPARTURES MANAGEMENT (SCHEDULED TOUR DEPARTURES)
// ==============================================================================

/**
 * List all departures for a specific date or date range.
 * Merges real database `departures` records with active bookings.
 */
function normalizeDepartureTime(value: unknown): string {
  const raw = String(value ?? '').trim();
  if (!raw) return '';
  const match = raw.match(/^(\d{1,2}):(\d{2})(?::\d{2})?\s*(AM|PM)?$/i);
  if (!match) return raw;
  let hour = Number(match[1]);
  const minute = match[2];
  const meridiem = match[3]?.toUpperCase();
  if (meridiem === 'PM' && hour < 12) hour += 12;
  if (meridiem === 'AM' && hour === 12) hour = 0;
  return `${String(hour).padStart(2, '0')}:${minute}`;
}

/**
 * Lists only explicit database departures in the selected inclusive date range.
 * Bookings are attached to real departure rows; bookings never synthesize
 * departures, capacities, times, vessels, or weather clearance.
 */
export async function getDeparturesForDateRange(startDate: string, endDate: string): Promise<OperationalDeparture[]> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate) || !/^\d{4}-\d{2}-\d{2}$/.test(endDate) || startDate > endDate) {
    throw new Error('A valid inclusive departure date range is required.');
  }

  if (!isSupabaseConfigured()) {
    if (import.meta.env?.DEV) {
      return getLocal<OperationalDeparture[]>(LOCAL_DEPARTURES_KEY, []).filter((departure) => departure.date >= startDate && departure.date <= endDate);
    }
    throw new Error('Supabase is not configured; live departures cannot be loaded.');
  }

  const [
    { data: dbDepartures, error: departuresError },
    allBookings,
    vessels,
    guides,
    { data: tourRows, error: toursError },
  ] = await Promise.all([
    supabase.from('departures').select('*').gte('date', startDate).lte('date', endDate),
    bookingRepository.listBookings(),
    listVessels(),
    listGuides(),
    // Departures are historical operational records and must still resolve
    // their tour after it has been unpublished or archived.
    supabase.from('tours').select('id,title,slug'),
  ]);

  if (departuresError) throw new Error(formatSupabaseError(departuresError));
  if (toursError) throw new Error(formatSupabaseError(toursError));
  const toursById = new Map((tourRows || []).map((tour: any) => [tour.id, tour]));

  const dayBookings = allBookings.filter((booking) => {
    const bookingDate = booking.date ? booking.date.split('T')[0] : '';
    return bookingDate >= startDate && bookingDate <= endDate && booking.status !== 'cancelled';
  });

  const groupedBookings = new Map<string, typeof dayBookings>();
  dayBookings.forEach((booking) => {
    const departureId = String((booking as any).departureId || '').trim();
    // Legacy bookings without a departure assignment remain visible in the
    // legacy booking list; never guess which new slot they belong to.
    if (!departureId) return;
    const group = groupedBookings.get(departureId) || [];
    group.push(booking);
    groupedBookings.set(departureId, group);
  });

  const departures: OperationalDeparture[] = (dbDepartures || []).map((dbDep: any) => {
    const startTime = normalizeDepartureTime(dbDep.start_time);
    const bookingsForDep = groupedBookings.get(String(dbDep.id)) || [];
    const tour = toursById.get(dbDep.tour_id);
    if (!tour) throw new Error(`Departure ${dbDep.id} references a tour that is not currently published.`);
    const vessel = vessels.find((item) => item.id === dbDep.vessel_id);
    const guide = guides.find((item) => item.id === dbDep.guide_id);
    const captain = guides.find((item) => item.id === dbDep.captain_id);
    const driver = guides.find((item) => item.id === dbDep.driver_id);

    const adultCount = bookingsForDep.reduce((sum, booking) => sum + (Number(booking.guests.adults) || 0), 0);
    const childCount = bookingsForDep.reduce((sum, booking) => sum + (Number(booking.guests.children) || 0), 0);
    const infantCount = bookingsForDep.reduce((sum, booking) => sum + (Number(booking.guests.infants) || 0), 0);
    const passengerCount = adultCount + childCount + infantCount;
    const effectivePassengers = Math.max(passengerCount, Number(dbDep.booked_passengers) || 0);
    const capacity = Math.max(0, Number(dbDep.capacity) || 0);

    const totalEur = bookingsForDep.reduce(
      (sum, booking) => sum + (Number(booking.pricing?.totalEur) || Number((booking as any).totalPrice) || 0),
      0
    );
    const paidEur = bookingsForDep.reduce(
      (sum, booking) => sum + ((booking as any).paymentStatus === 'paid'
        ? (Number(booking.pricing?.totalEur) || Number((booking as any).totalPrice) || 0)
        : 0),
      0
    );

    const pickupMap = new Map<string, { name: string; time: string; passengerCount: number; hotelName?: string }>();
    bookingsForDep.forEach((booking) => {
      const hotelName = (booking as any).pickup?.hotelName || (booking as any).customer?.hotelName || '';
      const name = hotelName || 'Pickup not specified';
      const pickupTime = String((booking as any).pickupTime || '');
      const pickupKey = `${name}_${pickupTime}`;
      const existing = pickupMap.get(pickupKey);
      const guests =
        (Number(booking.guests.adults) || 0) +
        (Number(booking.guests.children) || 0) +
        (Number(booking.guests.infants) || 0);
      if (existing) existing.passengerCount += guests;
      else pickupMap.set(pickupKey, { name, time: pickupTime, passengerCount: guests, hotelName: hotelName || undefined });
    });

    const status = (dbDep.status || 'scheduled') as DepartureStatus;
    const legacyStatus: OperationalStatus =
      status === 'boarding' ? 'Ready' :
      status === 'in_progress' ? 'Departed' :
      status === 'completed' ? 'Completed' :
      status === 'cancelled' ? 'Cancelled' :
      status === 'confirmed' ? 'Preparing' : 'Scheduled';

    return {
      id: dbDep.id,
      tourId: dbDep.tour_id,
      tourTitle: tour?.title || 'Tour record unavailable',
      tourSlug: tour?.slug || '',
      date: String(dbDep.date).split('T')[0],
      departureTime: startTime,
      startTime,
      endTime: normalizeDepartureTime(dbDep.end_time),
      capacity,
      remainingCapacity: Math.max(0, capacity - effectivePassengers),
      bookingsCount: bookingsForDep.length,
      passengerCount: effectivePassengers,
      adultCount,
      childCount,
      infantCount,
      pickupLocations: Array.from(pickupMap.values()),
      vesselId: dbDep.vessel_id || null,
      vesselName: vessel?.name || null,
      vesselType: vessel?.vessel_type || null,
      vesselCapacity: vessel ? Number(vessel.passenger_capacity) || null : null,
      guideId: dbDep.guide_id || null,
      guideName: guide?.full_name || null,
      guideRole: guide?.role || null,
      captainId: dbDep.captain_id || null,
      captainName: captain?.full_name || null,
      driverId: dbDep.driver_id || null,
      driverName: dbDep.driver_name || driver?.full_name || null,
      vehicleName: dbDep.vehicle_name || null,
      crewIds: dbDep.crew_ids || [],
      operationalStatus: legacyStatus,
      status,
      paymentSummary: {
        paidCount: bookingsForDep.filter((booking) => (booking as any).paymentStatus === 'paid').length,
        pendingCount: bookingsForDep.filter((booking) => (booking as any).paymentStatus !== 'paid').length,
        totalEur,
        outstandingEur: Math.max(0, totalEur - paidEur),
      },
      weatherCleared: null,
      notes: dbDep.notes || null,
    };
  });

  return departures.sort((a, b) => a.date.localeCompare(b.date) || a.departureTime.localeCompare(b.departureTime));
}

export async function getTodayDepartures(dateTarget?: string): Promise<OperationalDeparture[]> {
  const now = new Date();
  const localToday = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const date = dateTarget || localToday;
  return getDeparturesForDateRange(date, date);
}

/**
 * Lists active legacy bookings for a date that have no departure assignment.
 * They are intentionally not attached to any new slot; operations must
 * reconcile them before creating departures for the same tour/date.
 */
export async function getUnassignedLegacyBookings(date: string): Promise<UnassignedLegacyBooking[]> {
  if (!isSupabaseConfigured()) {
    if (import.meta.env?.DEV) return [];
    throw new Error('Supabase is not configured; legacy booking assignments cannot be verified.');
  }

  const { data, error } = await supabase
    .from('bookings')
    .select('id,booking_reference,tour_id,adult_count,child_count,infant_count,status,tours(title)')
    .eq('booking_date', date)
    .is('departure_id', null)
    .neq('status', 'cancelled')
    .order('created_at', { ascending: true });

  if (error) throw new Error(formatSupabaseError(error));

  return (data || []).map((row: any) => ({
    id: String(row.id),
    bookingReference: String(row.booking_reference || ''),
    tourId: String(row.tour_id),
    tourTitle: String(row.tours?.title || 'Tour title unavailable'),
    guestCount: (Number(row.adult_count) || 0) + (Number(row.child_count) || 0) + (Number(row.infant_count) || 0),
    status: String(row.status || 'pending'),
  }));
}

/**
 * Create or save a scheduled tour departure in Supabase
 */
export async function createDeparture(data: Partial<DepartureEntity>): Promise<{
  success: boolean;
  departure?: DepartureEntity;
  error?: string;
}> {
  const capacity = Math.floor(Number(data.capacity) || 0);
  const bookedPassengers = Math.max(0, Math.floor(Number(data.booked_passengers) || 0));
  const startTime = String(data.start_time || '').trim();
  const endTime = String(data.end_time || '').trim();

  if (!data.tour_id || !data.date || !startTime || !endTime || capacity <= 0) {
    return { success: false, error: 'Tour, date, actual start time, end time, and positive capacity are required.' };
  }
  const durationHours = Math.max(0, Number((data as any).duration_hours) || 0);
  if (endTime === startTime && durationHours < 24) {
    return { success: false, error: 'Equal start and end times require a tour duration of at least 24 hours.' };
  }
  if (endTime < startTime && durationHours <= 0) {
    return { success: false, error: 'An overnight departure requires a configured tour duration.' };
  }
  if (bookedPassengers > capacity) {
    return { success: false, error: 'Booked passengers cannot exceed the configured departure capacity.' };
  }

  const newDeparture: DepartureEntity = {
    id: data.id || '',
    tour_id: data.tour_id,
    tour_title: data.tour_title || '',
    tour_slug: data.tour_slug || '',
    date: data.date,
    start_time: startTime,
    end_time: endTime,
    capacity,
    booked_passengers: bookedPassengers,
    remaining_capacity: capacity - bookedPassengers,
    status: data.status || 'scheduled',
    guide_id: data.guide_id || null,
    vessel_id: data.vessel_id || null,
    captain_id: data.captain_id || null,
    driver_id: data.driver_id || null,
    driver_name: data.driver_name || null,
    vehicle_name: data.vehicle_name || null,
    crew_ids: data.crew_ids || [],
    notes: data.notes || null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  if (newDeparture.vessel_id) {
    const vessels = await listVessels();
    const vessel = vessels.find((item) => item.id === newDeparture.vessel_id);
    if (!vessel) return { success: false, error: 'The selected vessel does not exist in the live fleet records.' };
    if (!vessel.is_active || ['maintenance', 'dry_dock', 'inactive'].includes(vessel.status ?? '')) {
      return { success: false, error: `Cannot assign vessel "${vessel.name}": it is inactive or under maintenance.` };
    }
    if (bookedPassengers > vessel.passenger_capacity) {
      return { success: false, error: `Vessel capacity exceeded: "${vessel.name}" supports ${vessel.passenger_capacity} passengers.` };
    }
  }

  if (!isSupabaseConfigured()) {
    if (import.meta.env?.DEV) {
      const cached = getLocal<DepartureEntity[]>(LOCAL_DEPARTURES_KEY, []);
      newDeparture.id = `local-departure-${Date.now()}`;
      setLocal(LOCAL_DEPARTURES_KEY, [newDeparture, ...cached]);
      return { success: true, departure: newDeparture };
    }
    return { success: false, error: 'Supabase is not configured; the departure was not saved.' };
  }

  try {
    const conflicts = await detectAssignmentConflicts({
      departureId: data.id,
      tourId: newDeparture.tour_id,
      date: newDeparture.date,
      startTime: newDeparture.start_time,
      endTime: newDeparture.end_time,
      vesselId: newDeparture.vessel_id,
      guideId: newDeparture.guide_id,
      driverId: newDeparture.driver_id,
      bookedPassengers,
    });
    if (conflicts.length > 0) {
      return { success: false, error: conflicts[0].message };
    }
  } catch (conflictError) {
    return {
      success: false,
      error: conflictError instanceof Error
        ? conflictError.message
        : 'Resource conflicts could not be verified; no departure was saved.',
    };
  }

  const { data: rpcData, error: rpcError } = await supabase.rpc('upsert_departure_with_availability', {
    p_departure_id: nullableRpcText(data.id || null),
    p_tour_id: newDeparture.tour_id,
    p_date: newDeparture.date,
    p_start_time: newDeparture.start_time,
    p_end_time: newDeparture.end_time,
    p_capacity: newDeparture.capacity,
    p_status: newDeparture.status,
    p_vessel_id: nullableRpcText(newDeparture.vessel_id ?? null),
    p_guide_id: nullableRpcText(newDeparture.guide_id ?? null),
    p_driver_id: nullableRpcText(newDeparture.driver_id ?? null),
    p_notes: nullableRpcText(newDeparture.notes ?? null),
  });

  if (rpcError) {
    return { success: false, error: formatSupabaseError(rpcError) };
  }

  const result = rpcData as any;
  if (result?.success !== true || !result?.departure?.id) {
    return { success: false, error: result?.error || 'The database did not confirm the departure and availability update.' };
  }

  const savedDeparture: DepartureEntity = {
    ...newDeparture,
    ...result.departure,
    id: result.departure.id,
    booked_passengers: Number(result.departure.booked_passengers || 0),
    remaining_capacity: Number(result.departure.remaining_capacity || 0),
  };
  return { success: true, departure: savedDeparture };
}

/**
 * Update departure status and synchronize the operational status of bookings
 * assigned to that tour/date. Database errors are surfaced to the caller.
 */
export async function updateDepartureStatus(
  departureId: string,
  newStatus: DepartureStatus | OperationalStatus
): Promise<boolean> {
  const normalized = String(newStatus || 'scheduled').toLowerCase() as DepartureStatus;

  if (!isSupabaseConfigured()) {
    if (!import.meta.env?.DEV) return false;
    const cached = getLocal<DepartureEntity[]>(LOCAL_DEPARTURES_KEY, []);
    setLocal(LOCAL_DEPARTURES_KEY, cached.map((departure) =>
      departure.id === departureId
        ? { ...departure, status: normalized, updated_at: new Date().toISOString() }
        : departure
    ));
    return true;
  }

  const { data: departure, error: lookupError } = await supabase
    .from('departures')
    .select('id,tour_id,date,capacity,booked_passengers')
    .eq('id', departureId)
    .maybeSingle();

  if (lookupError || !departure) return false;

  const { error: departureError } = await supabase
    .from('departures')
    .update({ status: normalized, updated_at: new Date().toISOString() })
    .eq('id', departureId);

  if (departureError) return false;

  // The database trigger recalculates the daily summary from all slots.
  // Only bookings assigned to this exact departure may inherit its status.
  const { error: bookingError } = await supabase
    .from('bookings')
    .update({ operational_status: normalized })
    .eq('departure_id', departureId)
    .neq('status', 'cancelled');

  if (bookingError) return false;
  return true;
}

// ==============================================================================
// 2. ASSIGNMENT CONFLICT DETECTION (PRE-SAVE VALIDATION)
// ==============================================================================

function computeEndTime(startTime: string, durationHours?: number): string {
  const parts = (startTime || '08:30').split(':').map(Number);
  const dur = durationHours && durationHours > 0 ? durationHours : 8;
  const startMins = (parts[0] || 0) * 60 + (parts[1] || 0);
  const totalMins = (startMins + Math.round(dur * 60)) % (24 * 60);
  const endH = Math.floor(totalMins / 60);
  const endM = totalMins % 60;
  return `${String(endH).padStart(2, '0')}:${String(endM).padStart(2, '0')}`;
}

function isTimeConflicting(
  startA: string,
  endA?: string,
  startB?: string,
  endB?: string,
  durA?: number,
  durB?: number
): boolean {
  if (!startA || !startB) return false;
  if (startA.trim() === startB.trim()) return true;

  const toMins = (t?: string, defaultMins?: number) => {
    if (!t) return defaultMins ?? 0;
    const parts = t.split(':').map(Number);
    return (parts[0] || 0) * 60 + (parts[1] || 0);
  };

  const sA = toMins(startA, 510);
  const durMinsA = durA && durA > 0 ? Math.round(durA * 60) : 480;
  let eA = endA ? toMins(endA, sA + durMinsA) : sA + durMinsA;
  if (eA <= sA) eA += 24 * 60;

  const sB = toMins(startB, 510);
  const durMinsB = durB && durB > 0 ? Math.round(durB * 60) : 480;
  let eB = endB ? toMins(endB, sB + durMinsB) : sB + durMinsB;
  if (eB <= sB) eB += 24 * 60;

  return [-1440, 0, 1440].some((shift) =>
    Math.max(sA, sB + shift) < Math.min(eA, eB + shift)
  );
}

/**
 * Deep conflict detector: checks if vessel, guide, captain, or driver
 * is double-booked on overlapping departures, or if vessel capacity is exceeded.
 */
export async function detectAssignmentConflicts(params: {
  departureId?: string;
  tourId: string;
  date: string;
  startTime: string;
  endTime?: string;
  vesselId?: string | null;
  guideId?: string | null;
  captainId?: string | null;
  driverId?: string | null;
  bookedPassengers?: number;
}): Promise<AssignmentConflict[]> {
  const conflicts: AssignmentConflict[] = [];

  const [departures, vessels, guides, dynamicTours] = await Promise.all([
    getTodayDepartures(params.date),
    listVessels(),
    listGuides(),
    getPublishedTours(),
  ]);

  const targetDeparture = params.departureId
    ? departures.find((d) => d.id === params.departureId)
    : undefined;
  const targetTour = dynamicTours.find((t) => t.id === params.tourId);
  if (!targetTour) throw new Error('The selected tour is not currently published. Refresh the catalogue before assigning resources.');
  const targetDuration = targetTour.durationHours;
  const targetEndTime = params.endTime || targetDeparture?.endTime || (targetDuration ? computeEndTime(params.startTime, targetDuration) : null);
  if (!targetEndTime) throw new Error('A verified tour duration or actual departure end time is required to check resource conflicts.');

  const passengerCount = params.bookedPassengers ?? targetDeparture?.passengerCount ?? 0;

  // 1. Vessel Checks
  if (params.vesselId) {
    const vessel = vessels.find((v) => v.id === params.vesselId);
    if (!vessel) throw new Error('The selected vessel could not be verified in the live fleet registry; assignment is blocked.');
    if (vessel) {
      // Check active status
      if (!vessel.is_active || vessel.status === 'maintenance' || vessel.status === 'dry_dock' || vessel.status === 'inactive') {
        conflicts.push({
          type: 'vessel_inactive',
          entityId: vessel.id,
          entityName: vessel.name,
          message: `Vessel "${vessel.name}" is currently ${vessel.status || 'inactive'}. Inactive vessels cannot be assigned.`,
        });
      }

      // Check capacity
      if (passengerCount > vessel.passenger_capacity) {
        conflicts.push({
          type: 'vessel_capacity_exceeded',
          entityId: vessel.id,
          entityName: vessel.name,
          message: `Exceeds capacity: ${passengerCount} passengers booked, but "${vessel.name}" only holds ${vessel.passenger_capacity} pax (Over by ${passengerCount - vessel.passenger_capacity}).`,
        });
      }

      // Check double booking
      const busyDep = departures.find((d) => {
        if (d.id === params.departureId || d.vesselId !== params.vesselId || d.status === 'cancelled') {
          return false;
        }
        const busyTour = dynamicTours.find((t) => t.id === d.tourId);
        if (!busyTour) throw new Error(`Departure ${d.id} references a tour that is no longer published; resource conflicts cannot be verified.`);
        const busyDuration = busyTour.durationHours;
        const busyEndTime = d.endTime || (busyDuration ? computeEndTime(d.startTime || d.departureTime, busyDuration) : null);
        if (!busyEndTime) throw new Error(`Departure ${d.id} has no verified end time or tour duration; resource conflicts cannot be verified.`);
        return isTimeConflicting(
          d.startTime || d.departureTime,
          busyEndTime,
          params.startTime,
          targetEndTime,
          busyDuration,
          targetDuration
        );
      });

      if (busyDep) {
        conflicts.push({
          type: 'vessel_double_booked',
          entityId: vessel.id,
          entityName: vessel.name,
          conflictingDepartureId: busyDep.id,
          conflictingTourTitle: busyDep.tourTitle,
          message: `Vessel "${vessel.name}" is already assigned to "${busyDep.tourTitle}" at ${busyDep.departureTime}.`,
        });
      }
    }
  }

  // 2. Guide Checks
  if (params.guideId) {
    const guide = guides.find((g) => g.id === params.guideId);
    if (!guide) throw new Error('The selected tour guide could not be verified in the live staff registry; assignment is blocked.');
    if (guide) {
      if (!guide.is_active || ['day_off', 'leave', 'unavailable', 'inactive'].includes(String(guide.availability_status || '').toLowerCase())) {
        conflicts.push({
          type: 'guide_unavailable',
          entityId: guide.id,
          entityName: guide.full_name,
          message: `Tour Guide "${guide.full_name}" is not currently available for assignment.`,
        });
      }
      const busyDep = departures.find((d) => {
        if (d.id === params.departureId || d.guideId !== params.guideId || d.status === 'cancelled') {
          return false;
        }
        const busyTour = dynamicTours.find((t) => t.id === d.tourId);
        if (!busyTour) throw new Error(`Departure ${d.id} references a tour that is no longer published; resource conflicts cannot be verified.`);
        const busyDuration = busyTour.durationHours;
        const busyEndTime = d.endTime || (busyDuration ? computeEndTime(d.startTime || d.departureTime, busyDuration) : null);
        if (!busyEndTime) throw new Error(`Departure ${d.id} has no verified end time or tour duration; resource conflicts cannot be verified.`);
        return isTimeConflicting(
          d.startTime || d.departureTime,
          busyEndTime,
          params.startTime,
          targetEndTime,
          busyDuration,
          targetDuration
        );
      });

      if (busyDep) {
        conflicts.push({
          type: 'guide_double_booked',
          entityId: guide.id,
          entityName: guide.full_name,
          conflictingDepartureId: busyDep.id,
          conflictingTourTitle: busyDep.tourTitle,
          message: `Tour Guide "${guide.full_name}" is already dispatched to "${busyDep.tourTitle}" at ${busyDep.departureTime}.`,
        });
      }
    }
  }

  // 3. Captain Checks
  if (params.captainId) {
    const captain = guides.find((g) => g.id === params.captainId);
    if (!captain) throw new Error('The selected captain could not be verified in the live staff registry; assignment is blocked.');
    if (captain) {
      if (!captain.is_active || ['day_off', 'leave', 'unavailable', 'inactive'].includes(String(captain.availability_status || '').toLowerCase())) {
        conflicts.push({
          type: 'captain_unavailable',
          entityId: captain.id,
          entityName: captain.full_name,
          message: `Captain "${captain.full_name}" is not currently available for assignment.`,
        });
      }
      const busyDep = departures.find((d) => {
        if (
          d.id === params.departureId ||
          (d.captainId !== params.captainId && d.guideId !== params.captainId) ||
          d.status === 'cancelled'
        ) {
          return false;
        }
        const busyTour = dynamicTours.find((t) => t.id === d.tourId);
        if (!busyTour) throw new Error(`Departure ${d.id} references a tour that is no longer published; resource conflicts cannot be verified.`);
        const busyDuration = busyTour.durationHours;
        const busyEndTime = d.endTime || (busyDuration ? computeEndTime(d.startTime || d.departureTime, busyDuration) : null);
        if (!busyEndTime) throw new Error(`Departure ${d.id} has no verified end time or tour duration; resource conflicts cannot be verified.`);
        return isTimeConflicting(
          d.startTime || d.departureTime,
          busyEndTime,
          params.startTime,
          targetEndTime,
          busyDuration,
          targetDuration
        );
      });

      if (busyDep) {
        conflicts.push({
          type: 'captain_double_booked',
          entityId: captain.id,
          entityName: captain.full_name,
          conflictingDepartureId: busyDep.id,
          conflictingTourTitle: busyDep.tourTitle,
          message: `Captain "${captain.full_name}" is already piloting "${busyDep.tourTitle}" at ${busyDep.departureTime}.`,
        });
      }
    }
  }

  // 4. Driver Checks
  if (params.driverId) {
    const driver = guides.find((g) => g.id === params.driverId);
    if (!driver) throw new Error('The selected transfer driver could not be verified in the live staff registry; assignment is blocked.');
    if (driver) {
      if (!driver.is_active || ['day_off', 'leave', 'unavailable', 'inactive'].includes(String(driver.availability_status || '').toLowerCase())) {
        conflicts.push({
          type: 'driver_unavailable',
          entityId: driver.id,
          entityName: driver.full_name,
          message: `Transfer Driver "${driver.full_name}" is not currently available for assignment.`,
        });
      }
      const busyDep = departures.find((d) => {
        if (d.id === params.departureId || d.driverId !== params.driverId || d.status === 'cancelled') {
          return false;
        }
        const busyTour = dynamicTours.find((t) => t.id === d.tourId);
        if (!busyTour) throw new Error(`Departure ${d.id} references a tour that is no longer published; resource conflicts cannot be verified.`);
        const busyDuration = busyTour.durationHours;
        const busyEndTime = d.endTime || (busyDuration ? computeEndTime(d.startTime || d.departureTime, busyDuration) : null);
        if (!busyEndTime) throw new Error(`Departure ${d.id} has no verified end time or tour duration; resource conflicts cannot be verified.`);
        return isTimeConflicting(
          d.startTime || d.departureTime,
          busyEndTime,
          params.startTime,
          targetEndTime,
          busyDuration,
          targetDuration
        );
      });

      if (busyDep) {
        conflicts.push({
          type: 'driver_double_booked',
          entityId: driver.id,
          entityName: driver.full_name,
          conflictingDepartureId: busyDep.id,
          conflictingTourTitle: busyDep.tourTitle,
          message: `Transfer Driver "${driver.full_name}" is already assigned to "${busyDep.tourTitle}" pickup runs.`,
        });
      }
    }
  }

  return conflicts;
}

/**
 * Save operational assignment with pre-save conflict enforcement
 */
export async function saveAssignment(assignment: Partial<OperationalAssignment>): Promise<{
  success: boolean;
  error?: string;
  assignment?: OperationalAssignment;
  conflicts?: AssignmentConflict[];
}> {
  if (!assignment.tourId || !assignment.date || !assignment.departureTime) {
    return { success: false, error: 'Tour, date, and an explicit departure time are required.' };
  }
  if (!isSupabaseConfigured()) {
    return { success: false, error: 'Supabase is not configured; operational assignments were not saved.' };
  }

  const departureTime = normalizeDepartureTime(assignment.departureTime);
  const { data: candidates, error: lookupError } = await supabase
    .from('departures')
    .select('id,start_time,end_time,capacity')
    .eq('tour_id', assignment.tourId)
    .eq('date', assignment.date);

  if (lookupError) return { success: false, error: formatSupabaseError(lookupError) };

  const departure = (candidates || []).find(
    (item: any) => normalizeDepartureTime(item.start_time) === departureTime
  );

  if (!departure || !departure.end_time || Number(departure.capacity) <= 0) {
    return {
      success: false,
      error: 'Create a departure with an actual start time, end time, and capacity before assigning staff or a vessel.',
    };
  }

  const conflicts = await detectAssignmentConflicts({
    departureId: departure.id,
    tourId: assignment.tourId,
    date: assignment.date,
    startTime: departureTime,
    vesselId: assignment.vesselId || null,
    guideId: assignment.guideId || null,
    captainId: assignment.captainId || null,
    driverId: assignment.driverId || null,
  });

  if (conflicts.length > 0) {
    return { success: false, error: conflicts[0].message, conflicts };
  }

  const now = new Date().toISOString();
  const operationalStatus = assignment.status || 'Scheduled';
  const statusMap: Record<string, DepartureStatus> = {
    Scheduled: 'scheduled',
    Preparing: 'confirmed',
    Ready: 'boarding',
    Departed: 'in_progress',
    Completed: 'completed',
    Cancelled: 'cancelled',
  };

  const { error: departureUpdateError } = await supabase
    .from('departures')
    .update({
      vessel_id: assignment.vesselId || null,
      guide_id: assignment.guideId || null,
      captain_id: assignment.captainId || null,
      driver_id: assignment.driverId || null,
      crew_ids: assignment.crewIds || [],
      status: statusMap[operationalStatus] || 'scheduled',
      notes: assignment.notes || null,
      updated_at: now,
    })
    .eq('id', departure.id);

  if (departureUpdateError) {
    return { success: false, error: formatSupabaseError(departureUpdateError) };
  }

  const { data: saved, error: assignError } = await supabase
    .from('operational_assignments')
    .upsert({
      tour_id: assignment.tourId,
      date: assignment.date,
      departure_time: departureTime,
      vessel_id: assignment.vesselId || null,
      guide_id: assignment.guideId || null,
      status: operationalStatus,
      notes: assignment.notes || null,
      updated_at: now,
    }, { onConflict: 'tour_id,date,departure_time' })
    .select()
    .single();

  if (assignError || !saved) {
    return {
      success: false,
      error: assignError ? formatSupabaseError(assignError) : 'Assignment was not returned after saving.',
    };
  }

  const savedAssignment: OperationalAssignment = {
    ...assignment,
    id: saved.id,
    tourId: assignment.tourId,
    date: assignment.date,
    departureTime,
    vesselId: assignment.vesselId || null,
    guideId: assignment.guideId || null,
    status: operationalStatus as OperationalAssignment['status'],
    notes: assignment.notes || null,
    createdAt: saved.created_at,
    updatedAt: saved.updated_at,
  };

  return { success: true, assignment: savedAssignment };
}

// ==============================================================================
// 3. PASSENGER MANIFESTS (OFFICIAL & PIER DISPATCH)
// ==============================================================================

/**
 * Generates an authoritative passenger manifest for a departure.
 * Never exposes raw payment/credit card tokens.
 */
export async function getPassengerManifest(
  dateFilter?: string,
  tourIdFilter?: string
): Promise<PassengerManifestItem[]> {
  const date = dateFilter || new Date().toISOString().split('T')[0];
  // Fetch only the selected day's bookings rather than scanning the full
  // reservation history to build a single-day passenger manifest.
  const allBookings = await bookingRepository.listBookings({ date });
  const targetBookings = allBookings.filter((booking) => {
    const bookingDate = booking.date ? booking.date.split('T')[0] : '';
    if (bookingDate !== date) return false;
    if (tourIdFilter && tourIdFilter !== 'all' && booking.tourId !== tourIdFilter) return false;
    return booking.status !== 'cancelled';
  });

  const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const bookingIds = targetBookings.map((booking) => booking.bookingId).filter((id) => uuidPattern.test(id));
  let storedPassengers: any[] = [];
  const localMode = !isSupabaseConfigured();

  if (localMode && !import.meta.env.DEV) {
    throw new Error('Supabase is not configured; passenger manifests cannot be loaded in production.');
  }
  if (!localMode && bookingIds.length !== targetBookings.length) {
    throw new Error('One or more bookings are missing a database ID; passenger manifest records cannot be matched safely.');
  }

  if (!localMode && bookingIds.length > 0) {
    const { data, error } = await supabase
      .from('booking_passengers')
      .select('*')
      .in('booking_id', bookingIds)
      .order('booking_id', { ascending: true })
      .order('passenger_index', { ascending: true });
    if (error) throw new Error(formatSupabaseError(error));
    storedPassengers = data || [];
  }

  const localDetails = localMode
    ? getLocal<Record<string, Partial<PassengerManifestItem>>>(LOCAL_MANIFEST_PASSENGERS_KEY, {})
    : {};
  const manifest: PassengerManifestItem[] = [];

  targetBookings.forEach((booking) => {
    const bookingId = booking.bookingId;
    const rows = storedPassengers.filter((row) => row.booking_id === bookingId);
    const adultCount = Math.max(0, Number(booking.guests?.adults) || 0);
    const childCount = Math.max(0, Number(booking.guests?.children) || 0);
    const infantCount = Math.max(0, Number(booking.guests?.infants) || 0);
    const declaredPartyCount = adultCount + childCount + infantCount;
    const effectiveAdultCount = declaredPartyCount === 0 ? 1 : adultCount;
    const partyCount = Math.max(1, declaredPartyCount, rows.length);
    const rawPaymentStatus = String(booking.paymentStatus || 'pending').toLowerCase();
    const paymentStatus: PassengerManifestItem['paymentStatus'] =
      rawPaymentStatus === 'paid' ? 'paid' :
      rawPaymentStatus === 'deposit_paid' ? 'deposit_paid' :
      rawPaymentStatus === 'partially_paid' ? 'partially_paid' :
      rawPaymentStatus === 'pay_on_arrival' ? 'pay_on_arrival' : 'pending';
    const extrasList = Array.isArray(booking.extras) && booking.extras.length > 0
      ? booking.extras.map((extra: any) => `${extra.name || extra.id} (x${extra.quantity || 1})`).join(', ')
      : null;

    for (let passengerIndex = 0; passengerIndex < partyCount; passengerIndex++) {
      const row = rows.find((item) => Number(item.passenger_index) === passengerIndex);
      const fallbackType: PassengerManifestItem['passengerType'] =
        passengerIndex < effectiveAdultCount ? 'adult' :
        passengerIndex < effectiveAdultCount + childCount ? 'child' : 'infant';
      const isLeadPassenger = row?.is_lead_passenger ?? row?.is_lead ?? passengerIndex === 0;
      const fallbackName = passengerIndex === 0
        ? `${booking.customer.firstName || ''} ${booking.customer.lastName || ''}`.trim()
        : `Guest ${passengerIndex} (${booking.customer.lastName || 'Party'})`;
      const local = localDetails[`${bookingId}:${passengerIndex}`] || {};
      const rawPassengerType = local.passengerType ?? row?.passenger_type;
      const passengerType: PassengerManifestItem['passengerType'] =
        rawPassengerType === 'adult' || rawPassengerType === 'child' || rawPassengerType === 'infant'
          ? rawPassengerType
          : fallbackType;

      manifest.push({
        id: row?.id || `pass-${booking.bookingReference}-${passengerIndex}`,
        bookingId,
        passengerIndex,
        bookingReference: booking.bookingReference,
        tourId: booking.tourId,
        tourTitle: booking.tourTitle,
        tourDate: booking.date || date,
        departureTime: (booking as any).departureTime || 'Not scheduled',
        fullName: local.fullName ?? row?.full_name ?? fallbackName ?? 'Guest',
        nationality: local.nationality ?? row?.nationality ?? booking.customer.country ?? null,
        passportOrId: local.passportOrId ?? row?.passport_or_id_number ?? null,
        dateOfBirth: local.dateOfBirth ?? row?.date_of_birth ?? null,
        gender: local.gender ?? row?.gender ?? null,
        passengerType,
        phone: local.phone ?? row?.phone ?? (passengerIndex === 0 && booking.customer.phoneNumber
          ? `${booking.customer.countryCode || ''} ${booking.customer.phoneNumber}`.trim()
          : null),
        hotel: local.hotel ?? row?.pickup_location ?? booking.pickup.hotelName ?? booking.customer.hotelName ?? 'Direct Arrival',
        pickupTime: (booking as any).pickupTime || 'Not scheduled',
        specialRequests: local.specialRequests ?? row?.special_requests ?? (passengerIndex === 0 ? booking.customer.specialRequests : null) ?? null,
        extras: extrasList,
        paymentStatus,
        bookingStatus: (booking.status as any) || 'confirmed',
        partySize: partyCount,
        isLeadPassenger,
      });
    }
  });

  return manifest;
}

export async function updateManifestPassenger(
  passengerId: string,
  updates: Partial<PassengerManifestItem>
): Promise<boolean> {
  void passengerId;
  const bookingId = updates.bookingId;
  const passengerIndex = Number(updates.passengerIndex);
  const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  if (!bookingId || !uuidPattern.test(bookingId)) {
    throw new Error('A valid database booking ID is required to save passenger details.');
  }
  if (!Number.isInteger(passengerIndex) || passengerIndex < 0) {
    throw new Error('A valid passenger position is required to save passenger details.');
  }
  if (!updates.fullName?.trim()) {
    throw new Error('Passenger full name is required.');
  }

  const payload = {
    booking_id: bookingId,
    passenger_index: passengerIndex,
    full_name: updates.fullName.trim(),
    nationality: updates.nationality || null,
    passport_or_id_number: updates.passportOrId || null,
    date_of_birth: updates.dateOfBirth || null,
    gender: updates.gender || null,
    passenger_type: updates.passengerType || 'adult',
    is_lead_passenger: updates.isLeadPassenger ?? passengerIndex === 0,
    is_lead: updates.isLeadPassenger ?? passengerIndex === 0,
    phone: updates.phone || null,
    special_requests: updates.specialRequests || null,
    pickup_location: updates.hotel || null,
  };

  if (!isSupabaseConfigured()) {
    if (!import.meta.env.DEV) throw new Error('Supabase is not configured; passenger details cannot be saved in production.');
    const local = getLocal<Record<string, Partial<PassengerManifestItem>>>(LOCAL_MANIFEST_PASSENGERS_KEY, {});
    local[`${bookingId}:${passengerIndex}`] = { ...local[`${bookingId}:${passengerIndex}`], ...updates };
    setLocal(LOCAL_MANIFEST_PASSENGERS_KEY, local);
    return true;
  }

  const { data, error } = await supabase
    .from('booking_passengers')
    .upsert(payload, { onConflict: 'booking_id,passenger_index' })
    .select('id')
    .single();

  if (error) throw new Error(formatSupabaseError(error));
  if (!data?.id) throw new Error('Passenger details were not saved; no database record was returned.');
  return true;
}

// ==============================================================================
// 4. PICKUP MANAGEMENT & STAFF BOARD
// ==============================================================================

/**
 * List daily pickup schedules with support for all 5 statuses:
 * 'pending' | 'confirmed' | 'picked_up' | 'no_show' | 'cancelled'
 */
export async function getDailyPickupSchedule(dateTarget?: string): Promise<PickupScheduleItem[]> {
  const date = dateTarget || new Date().toISOString().split('T')[0];
  // Limit the pickup board to the selected day; loading the full booking history
  // adds an unnecessary paginated database scan to every calendar refresh.
  const allBookings = await bookingRepository.listBookings({ date });

  // The database is authoritative in production. A failed query must not be
  // silently replaced by stale browser data.
  let dbPickups: any[] = [];
  if (isSupabaseConfigured()) {
    const { data, error } = await supabase
      .from('pickup_schedules')
      .select('*')
      .eq('tour_date', date);
    if (error) throw new Error(formatSupabaseError(error));
    dbPickups = data || [];
  }

  // Browser-local pickup overrides are restricted to the explicit dev sandbox.
  const cachedExtras = import.meta.env?.DEV
    ? getLocal<Record<string, Partial<PickupScheduleItem>>>(LOCAL_PICKUPS_KEY, {})
    : {};

  const dayBookings = allBookings.filter((b) => {
    const bDate = b.date ? b.date.split('T')[0] : '';
    return bDate === date && b.status !== 'cancelled';
  });

  return dayBookings.map((b) => {
    const extra = cachedExtras[b.bookingReference] || {};
    const dbItem = dbPickups.find((p) => p.booking_reference === b.bookingReference);

    const partySize = (b.guests.adults || 1) + (b.guests.children || 0) + (b.guests.infants || 0);

    const rawStatus = dbItem?.status || extra.status || (b as any).pickupStatus || 'pending';
    const normalizedStatus: PickupStatus =
      rawStatus === 'Picked Up' || rawStatus === 'picked_up'
        ? 'picked_up'
        : rawStatus === 'No Show' || rawStatus === 'no_show'
        ? 'no_show'
        : rawStatus === 'Confirmed' || rawStatus === 'confirmed'
        ? 'confirmed'
        : rawStatus === 'Cancelled' || rawStatus === 'cancelled'
        ? 'cancelled'
        : 'pending';

    return {
      id: dbItem?.id || b.bookingId || b.bookingReference,
      bookingId: b.bookingId || b.bookingReference,
      bookingReference: b.bookingReference,
      customerName: `${b.customer.firstName} ${b.customer.lastName}`,
      customerPhone: b.customer.phoneNumber
        ? `${b.customer.countryCode || ''} ${b.customer.phoneNumber}`.trim()
        : null,
      hotelName: dbItem?.hotel || b.pickup.hotelName || b.customer.hotelName || 'Not provided',
      roomNumber: b.pickup.roomNumber || b.customer.roomNumber || null,
      pickupArea: dbItem?.location || b.pickup.area || 'Not specified',
      pickupTime: dbItem?.pickup_time || extra.pickupTime || (b as any).pickupTime || 'Not scheduled',
      passengerCount: partySize,
      tourTitle: b.tourTitle,
      tourDate: b.date || date,
      departureTime: (b as any).departureTime || '08:30',
      driverId: dbItem?.driver_id || extra.driverId || null,
      driverName: dbItem?.driver_name || extra.driverName || 'Unassigned driver',
      driverVehicle: dbItem?.vehicle || extra.driverVehicle || 'Unassigned vehicle',
      status: normalizedStatus,
      specialRequests: b.customer.specialRequests || null,
      notes: dbItem?.notes || extra.notes || null,
    };
  }).sort((a, b) => a.pickupTime.localeCompare(b.pickupTime));
}

/**
 * Update pickup status and driver assignment on the pickup board
 */
export async function updatePickupScheduleStatus(
  bookingRef: string,
  newStatus: PickupStatus,
  driverVehicle?: string,
  driverName?: string,
  pickupTime?: string,
  driverId?: string
): Promise<boolean> {
  const normalized = (newStatus || 'pending').toLowerCase() as PickupStatus;
  const reference = bookingRef?.trim().toUpperCase();
  if (!reference) throw new Error('A booking reference is required.');

  if (!isSupabaseConfigured()) {
    if (!import.meta.env?.DEV) {
      throw new Error('The live pickup scheduling service is unavailable. No changes were saved.');
    }
    const cached = getLocal<Record<string, Partial<PickupScheduleItem>>>(LOCAL_PICKUPS_KEY, {});
    cached[reference] = {
      ...(cached[reference] || {}),
      status: normalized,
      ...(driverVehicle !== undefined ? { driverVehicle: driverVehicle.trim() } : {}),
      ...(driverName !== undefined ? { driverName: driverName.trim() } : {}),
      ...(pickupTime !== undefined ? { pickupTime } : {}),
      ...(driverId !== undefined ? { driverId } : {}),
    };
    setLocal(LOCAL_PICKUPS_KEY, cached);
    return true;
  }

  const { data: bookingDetails, error: bookingDetailsError } = await supabase
    .from('bookings')
    .select('id,booking_date,adult_count,child_count,infant_count,pickup_hotel_name,special_requests,customer_id,pickup_status,driver_vehicle,customers(first_name,last_name,phone,hotel),pickup_locations(name,area),tours(title)')
    .eq('booking_reference', reference)
    .maybeSingle();
  if (bookingDetailsError) throw new Error(formatSupabaseError(bookingDetailsError));
  if (!bookingDetails?.id) throw new Error('Booking not found. Pickup changes were not saved.');

  const { data: scheduleRows, error: scheduleReadError } = await supabase
    .from('pickup_schedules')
    .select('id')
    .eq('booking_reference', reference)
    .limit(1);
  if (scheduleReadError) throw new Error(formatSupabaseError(scheduleReadError));

  const scheduleId = scheduleRows?.[0]?.id;
  const hasAssignmentInput = driverName !== undefined || driverVehicle !== undefined || pickupTime !== undefined || driverId !== undefined;
  const customer = Array.isArray(bookingDetails.customers) ? bookingDetails.customers[0] : bookingDetails.customers;
  const pickupLocation = Array.isArray(bookingDetails.pickup_locations) ? bookingDetails.pickup_locations[0] : bookingDetails.pickup_locations;
  const tour = Array.isArray(bookingDetails.tours) ? bookingDetails.tours[0] : bookingDetails.tours;
  const hotel = bookingDetails.pickup_hotel_name || customer?.hotel;
  const location = pickupLocation?.area || pickupLocation?.name;
  const customerName = [customer?.first_name, customer?.last_name].filter(Boolean).join(' ').trim();

  if (hasAssignmentInput && !scheduleId &&
      (!pickupTime || !driverName?.trim() || !driverVehicle?.trim() || !hotel?.trim() || !location?.trim() || !customerName)) {
    throw new Error('A real pickup time, driver, vehicle, customer and pickup location are required before a pickup schedule can be created.');
  }

  const bookingPatch: TablesUpdate<'bookings'> = {
    pickup_status: normalized,
    updated_at: new Date().toISOString(),
  };
  if (driverVehicle !== undefined) bookingPatch.driver_vehicle = driverVehicle.trim() || null;

  const { data: savedBooking, error: bookingError } = await supabase
    .from('bookings')
    .update(bookingPatch)
    .eq('booking_reference', reference)
    .select('id')
    .maybeSingle();
  if (bookingError) throw new Error(formatSupabaseError(bookingError));
  if (!savedBooking?.id) throw new Error('The booking was not found or its pickup update was not confirmed.');

  try {
    if (hasAssignmentInput && !scheduleId) {
      const passengerCount = Number(bookingDetails.adult_count || 0) +
        Number(bookingDetails.child_count || 0) + Number(bookingDetails.infant_count || 0);
      const { data, error } = await supabase.from('pickup_schedules').insert({
        booking_id: bookingDetails.id,
        booking_reference: reference,
        customer_name: customerName,
        customer_phone: customer?.phone || null,
        hotel,
        location,
        pickup_time: pickupTime,
        driver_id: driverId || null,
        driver_name: driverName!.trim(),
        vehicle: driverVehicle!.trim(),
        passenger_count: passengerCount,
        tour_title: tour?.title || null,
        tour_date: bookingDetails.booking_date,
        departure_time: null,
        status: normalized,
        special_requests: bookingDetails.special_requests || null,
      }).select('id').single();
      if (error) throw new Error(formatSupabaseError(error));
      if (!data?.id) throw new Error('Pickup schedule creation returned no database record.');
    } else if (scheduleId) {
      const schedulePatch: TablesUpdate<'pickup_schedules'> = {
        status: normalized,
        updated_at: new Date().toISOString(),
      };
      if (driverVehicle !== undefined) schedulePatch.vehicle = driverVehicle.trim() || null;
      if (driverName !== undefined) schedulePatch.driver_name = driverName.trim() || null;
      if (pickupTime !== undefined) schedulePatch.pickup_time = pickupTime;
      if (driverId !== undefined) schedulePatch.driver_id = driverId || null;
      const { data, error } = await supabase
        .from('pickup_schedules')
        .update(schedulePatch)
        .eq('id', scheduleId)
        .select('id')
        .maybeSingle();
      if (error) throw new Error(formatSupabaseError(error));
      if (!data?.id) throw new Error('Pickup schedule was not updated because its record no longer exists.');
    }
  } catch (scheduleError) {
    const { error: rollbackError } = await supabase
      .from('bookings')
      .update({
        pickup_status: bookingDetails.pickup_status,
        driver_vehicle: bookingDetails.driver_vehicle,
        updated_at: new Date().toISOString(),
      })
      .eq('id', bookingDetails.id);
    if (rollbackError) {
      throw new Error(`Pickup schedule update failed: ${formatSupabaseError(scheduleError)}. Booking status rollback also failed: ${formatSupabaseError(rollbackError)}`);
    }
    throw new Error(`Pickup schedule update failed; the booking status was restored: ${formatSupabaseError(scheduleError)}`);
  }

  const cached = getLocal<Record<string, Partial<PickupScheduleItem>>>(LOCAL_PICKUPS_KEY, {});
  cached[reference] = {
    ...(cached[reference] || {}),
    status: normalized,
    ...(driverVehicle !== undefined ? { driverVehicle: driverVehicle.trim() } : {}),
    ...(driverName !== undefined ? { driverName: driverName.trim() } : {}),
    ...(pickupTime !== undefined ? { pickupTime } : {}),
    ...(driverId !== undefined ? { driverId } : {}),
  };
  setLocal(LOCAL_PICKUPS_KEY, cached);
  return true;
}

// ==============================================================================
// 5. VESSELS FLEET MANAGEMENT
// ==============================================================================

export async function listVessels(): Promise<DbVessel[]> {
  if (!isSupabaseConfigured()) {
    if (!import.meta.env.DEV) throw new Error('Supabase is not configured; the production vessel fleet cannot be loaded.');
    return getLocal<DbVessel[]>(LOCAL_VESSELS_KEY, INITIAL_VESSELS);
  }

  const { data, error } = await supabase.from('vessels').select('*').order('name');
  if (error) throw new Error(formatSupabaseError(error));
  const vessels: DbVessel[] = (data || []).map((row: any) => ({
    ...row,
    // The canonical maintenance date takes precedence; retain the legacy
    // field as a compatibility alias for the existing fleet editor.
    next_maintenance: row.next_maintenance_date || row.next_maintenance || null,
    next_maintenance_date: row.next_maintenance_date || row.next_maintenance || null,
    status: row.status || (row.is_active ? 'active' : 'inactive'),
  }));
  setLocal(LOCAL_VESSELS_KEY, vessels);
  return vessels;
}

export async function saveVessel(vessel: Partial<DbVessel>): Promise<DbVessel> {
  const maintenanceDate = (vessel.next_maintenance_date || vessel.next_maintenance || '').trim() || null;
  if (!isSupabaseConfigured()) {
    if (!import.meta.env.DEV) {
      throw new Error('Vessel management is unavailable because the production database is not configured.');
    }

    const all = getLocal<DbVessel[]>(LOCAL_VESSELS_KEY, INITIAL_VESSELS);
    const status = vessel.status || (vessel.is_active === true ? 'active' : 'inactive');
    const isActive = status === 'active' || status === 'in_service';
    const now = new Date().toISOString();
    const saved: DbVessel = vessel.id
      ? { ...all.find((item) => item.id === vessel.id)!, ...vessel, next_maintenance: maintenanceDate, next_maintenance_date: maintenanceDate, status, is_active: isActive, updated_at: now } as DbVessel
      : {
          id: `ves-${Date.now().toString(36)}`,
          name: vessel.name || 'New Vessel',
          vessel_type: vessel.vessel_type || 'motor_yacht',
          registration_number: vessel.registration_number || null,
          port_marina: vessel.port_marina || 'Hurghada Marina',
          passenger_capacity: vessel.passenger_capacity || 35,
          crew_capacity: vessel.crew_capacity || 4,
          year_built: vessel.year_built || new Date().getFullYear(),
          safety_inspection_expiry: vessel.safety_inspection_expiry || '2027-12-31',
          amenities: vessel.amenities || ['Life Vests', 'First Aid Kit'],
          is_active: isActive,
          status,
          maintenance_notes: vessel.maintenance_notes || null,
          next_maintenance: maintenanceDate,
          next_maintenance_date: maintenanceDate,
          crew: vessel.crew || null,
          created_at: now,
          updated_at: now,
        } as DbVessel;
    setLocal(LOCAL_VESSELS_KEY, vessel.id
      ? all.map((item) => item.id === vessel.id ? saved : item)
      : [saved, ...all]);
    return saved;
  }

  const status = vessel.status || (vessel.is_active === true ? 'active' : 'inactive');
  const isActive = status === 'active' || status === 'in_service';
  const name = vessel.name?.trim();
  const registrationNumber = vessel.registration_number?.trim() || null;
  const portMarina = vessel.port_marina?.trim();
  const passengerCapacity = Number(vessel.passenger_capacity);
  const crewCapacity = Number(vessel.crew_capacity);

  if (!name) throw new Error('A vessel name is required.');
  if (!registrationNumber) throw new Error('A verified vessel registration number is required.');
  if (!portMarina) throw new Error('A verified home port or marina is required.');
  if (!Number.isInteger(passengerCapacity) || passengerCapacity < 1) {
    throw new Error('A valid passenger capacity is required.');
  }
  if (!Number.isInteger(crewCapacity) || crewCapacity < 1) {
    throw new Error('A valid crew capacity is required.');
  }

  const payload: TablesInsert<'vessels'> = {
    ...(vessel.id ? { id: vessel.id } : {}),
    name,
    vessel_type: vessel.vessel_type || 'motor_yacht',
    registration_number: registrationNumber,
    port_marina: portMarina,
    passenger_capacity: passengerCapacity,
    crew_capacity: crewCapacity,
    year_built: vessel.year_built || null,
    safety_inspection_expiry: vessel.safety_inspection_expiry || null,
    amenities: vessel.amenities || [],
    is_active: isActive,
    status,
    maintenance_notes: vessel.maintenance_notes || null,
    // Keep both columns synchronized until the legacy column is retired.
    next_maintenance: maintenanceDate,
    next_maintenance_date: maintenanceDate,
    crew: vessel.crew || null,
  };
  if (vessel.year_built !== undefined && vessel.year_built !== null) {
    const year = Number(vessel.year_built);
    if (!Number.isInteger(year) || year < 1900 || year > new Date().getFullYear()) {
      throw new Error('Enter a valid vessel build year.');
    }
  }
  if (isActive) {
    const inspectionExpiry = payload.safety_inspection_expiry ? new Date(`${String(payload.safety_inspection_expiry)}T23:59:59`) : null;
    if (!inspectionExpiry || Number.isNaN(inspectionExpiry.getTime()) || inspectionExpiry.getTime() < Date.now()) {
      throw new Error('An active vessel must have a valid, unexpired safety inspection date.');
    }
  }
  if (vessel.id) {
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(vessel.id)) {
      throw new Error('The vessel identifier is invalid. Refresh the fleet list and try again.');
    }
    payload.id = vessel.id;
  }

  const { data, error } = await supabase
    .from('vessels')
    .upsert(payload)
    .select('*')
    .single();
  if (error || !data) {
    throw new Error(error?.message || 'The database did not return the saved vessel.');
  }

  const saved: DbVessel = {
    ...data,
    status: data.status || (data.is_active ? 'active' : 'inactive'),
  };
  const cached = getLocal<DbVessel[]>(LOCAL_VESSELS_KEY, []);
  setLocal(LOCAL_VESSELS_KEY, [saved, ...cached.filter((item) => item.id !== saved.id)]);
  return saved;
}

export async function deleteVessel(id: string): Promise<boolean> {
  if (!isSupabaseConfigured()) {
    if (!import.meta.env.DEV) {
      throw new Error('Vessel management is unavailable because the production database is not configured.');
    }
    const all = getLocal<DbVessel[]>(LOCAL_VESSELS_KEY, INITIAL_VESSELS);
    setLocal(LOCAL_VESSELS_KEY, all.filter((item) => item.id !== id));
    return true;
  }

  const { count: assignedDepartureCount, error: assignmentError } = await supabase
    .from('departures')
    .select('id', { count: 'exact', head: true })
    .eq('vessel_id', id);
  if (assignmentError) throw new Error(formatSupabaseError(assignmentError));
  if ((assignedDepartureCount || 0) > 0) {
    throw new Error('This vessel is referenced by departure history. Mark it inactive or under maintenance instead of deleting it.');
  }

  const { data, error } = await supabase
    .from('vessels')
    .delete()
    .eq('id', id)
    .select('id')
    .maybeSingle();
  if (error) throw new Error(formatSupabaseError(error));
  if (!data?.id) throw new Error('The vessel was not found or could not be deleted.');

  const cached = getLocal<DbVessel[]>(LOCAL_VESSELS_KEY, []);
  setLocal(LOCAL_VESSELS_KEY, cached.filter((item) => item.id !== id));
  return true;
}

// ==============================================================================
// 6. GUIDES & OPERATIONAL STAFF PROFILES
// ==============================================================================

export async function listGuides(): Promise<DbGuide[]> {
  if (!isSupabaseConfigured()) {
    if (!import.meta.env?.DEV) {
      throw new Error('Supabase is not configured; operational staff records cannot be loaded in production.');
    }
    return getLocal<DbGuide[]>(LOCAL_GUIDES_KEY, INITIAL_GUIDES);
  }

  const { data, error } = await supabase.from('guides').select('*').order('full_name');
  if (error) throw new Error(formatSupabaseError(error));

  const guides: DbGuide[] = (data || []).map((row: any) => ({
    ...row,
    availability_status: row.availability_status || (row.is_active ? 'available' : 'unavailable'),
  }));
  setLocal(LOCAL_GUIDES_KEY, guides);
  return guides;
}

export async function saveGuide(guide: Partial<DbGuide>): Promise<DbGuide> {
  const avail = guide.availability_status || (guide.is_active !== false ? 'available' : 'unavailable');
  const isActive = avail === 'available' || avail === 'on_duty';
  const now = new Date().toISOString();

  if (!isSupabaseConfigured()) {
    if (!import.meta.env?.DEV) {
      throw new Error('Supabase is not configured; staff profiles cannot be saved in production.');
    }

    const all = getLocal<DbGuide[]>(LOCAL_GUIDES_KEY, INITIAL_GUIDES);
    const existing = guide.id ? all.find((item) => item.id === guide.id) : undefined;
    if (guide.id && !existing) throw new Error('The selected staff profile no longer exists.');
    const saved: DbGuide = {
      ...(existing || {}),
      ...guide,
      id: guide.id || `gui-${Date.now().toString(36)}`,
      full_name: guide.full_name?.trim() || existing?.full_name || 'Staff Member',
      role: guide.role || existing?.role || 'guide',
      languages: guide.languages || existing?.languages || ['English', 'Arabic'],
      phone: guide.phone ?? existing?.phone ?? null,
      email: guide.email ?? existing?.email ?? null,
      license_number: guide.license_number ?? existing?.license_number ?? null,
      rating: guide.rating ?? existing?.rating ?? 5,
      is_active: isActive,
      availability_status: avail,
      notes: guide.notes ?? existing?.notes ?? null,
      created_at: existing?.created_at || now,
      updated_at: now,
    } as DbGuide;
    setLocal(LOCAL_GUIDES_KEY, guide.id
      ? all.map((item) => item.id === guide.id ? saved : item)
      : [saved, ...all]);
    return saved;
  }

  const fullName = guide.full_name?.trim();
  if (!fullName) throw new Error('A staff member name is required.');
  const payload: TablesInsert<'guides'> = {
    full_name: fullName,
    role: guide.role || 'guide',
    languages: guide.languages || ['English', 'Arabic'],
    phone: guide.phone || null,
    email: guide.email || null,
    license_number: guide.license_number || null,
    rating: guide.rating ?? 5,
    is_active: isActive,
    availability_status: avail,
    notes: guide.notes || null,
    updated_at: now,
  };

  const result = guide.id
    ? await supabase.from('guides').update(payload).eq('id', guide.id).select('*').maybeSingle()
    : await supabase.from('guides').insert(payload).select('*').single();

  if (result.error) throw new Error(formatSupabaseError(result.error));
  if (!result.data) throw new Error('The staff profile was not saved or is no longer accessible.');

  const saved = {
    ...result.data,
    availability_status: result.data.availability_status || (result.data.is_active ? 'available' : 'unavailable'),
  } as DbGuide;
  const all = await listGuides();
  setLocal(LOCAL_GUIDES_KEY, all);
  return saved;
}

export async function deleteGuide(id: string): Promise<boolean> {
  if (!id.trim()) throw new Error('A staff profile ID is required.');
  const all = await listGuides();

  if (!isSupabaseConfigured()) {
    if (!import.meta.env.DEV) throw new Error('Supabase is not configured; staff profiles cannot be deleted in production.');
    setLocal(LOCAL_GUIDES_KEY, all.filter((guide) => guide.id !== id));
    return true;
  }

  const { data, error } = await supabase
    .from('guides')
    .delete()
    .eq('id', id)
    .select('id')
    .maybeSingle();
  if (error) throw new Error(formatSupabaseError(error));
  if (!data?.id) throw new Error('The staff profile was not deleted because it no longer exists or is not accessible.');

  setLocal(LOCAL_GUIDES_KEY, all.filter((guide) => guide.id !== id));
  return true;
}

// ==============================================================================
// 7. AVAILABILITY SLOTS
// ==============================================================================

export async function listAvailabilitySlots(startDate: string, endDate: string): Promise<AvailabilitySlot[]> {
  const isValidDate = (value: string) => {
    if (!/^\\d{4}-\\d{2}-\\d{2}$/.test(value)) return false;
    const parsed = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
  };
  if (!isValidDate(startDate) || !isValidDate(endDate) || startDate > endDate) {
    throw new Error('A valid inclusive availability date range is required.');
  }
  const rangeDays = (Date.parse(`${endDate}T00:00:00.000Z`) - Date.parse(`${startDate}T00:00:00.000Z`)) / 86400000 + 1;
  if (rangeDays > 366) {
    throw new Error('Availability can be viewed for up to 366 days at a time.');
  }

  if (!isSupabaseConfigured()) {
    if (import.meta.env?.DEV) return [];
    throw new Error('Supabase is not configured; live availability cannot be loaded.');
  }

  // Always constrain the database read to the requested window. Paginate in
  // small chunks so a busy season cannot hit PostgREST's response/statement
  // limits merely because the table contains many tours and dates.
  const pageSize = 500;
  const rows: any[] = [];
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await supabase
      .from('tour_availability')
      .select('id,tour_id,date,max_capacity,booked_count,status,notes,is_blackout')
      .gte('date', startDate)
      .lte('date', endDate)
      .order('date', { ascending: true })
      .range(offset, offset + pageSize - 1);

    if (error) throw new Error(formatSupabaseError(error));
    const page = data || [];
    rows.push(...page);
    if (page.length < pageSize) break;
  }
  if (!rows.length) return [];

  const tourIds = [...new Set(rows.map((row: any) => row.tour_id).filter(Boolean))];
  const dates = [...new Set(rows.map((row: any) => String(row.date).slice(0, 10)))].sort();
  const firstAvailabilityDate = dates[0];
  const lastAvailabilityDate = dates[dates.length - 1];
  if (!firstAvailabilityDate || !lastAvailabilityDate || tourIds.length === 0) return [];

  // The public availability RPC is the source of truth: a date is open only
  // when it has a confirmed, non-blackout departure with bookable capacity.
  const start = new Date(`${firstAvailabilityDate}T00:00:00.000Z`);
  const finish = new Date(`${lastAvailabilityDate}T00:00:00.000Z`);
  const dateRanges: Array<{ startDate: string; endDate: string }> = [];
  for (let cursor = new Date(start); cursor <= finish;) {
    const chunkEnd = new Date(cursor);
    chunkEnd.setUTCDate(chunkEnd.getUTCDate() + 365);
    if (chunkEnd > finish) chunkEnd.setTime(finish.getTime());
    dateRanges.push({
      startDate: cursor.toISOString().slice(0, 10),
      endDate: chunkEnd.toISOString().slice(0, 10),
    });
    cursor = new Date(chunkEnd);
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }

  const { data: tours, error: toursError } = await supabase
    .from('tours')
    .select('id,title,slug,departure_time')
    .in('id', tourIds);
  if (toursError) throw new Error(formatSupabaseError(toursError));

  // Bound RPC concurrency to four tours at a time to protect the database.
  const scheduleGroups: any[][] = [];
  for (let offset = 0; offset < tourIds.length; offset += 4) {
    const batch = await Promise.all(tourIds.slice(offset, offset + 4).map(async (tourId) => {
      const chunks = await Promise.all(dateRanges.map(async (range) => {
        const { data, error: scheduleError } = await supabase.rpc('get_tour_availability_schedule', {
          p_tour_identifier: String(tourId),
          p_start_date: range.startDate,
          p_end_date: range.endDate,
        });
        if (scheduleError) throw new Error(formatSupabaseError(scheduleError));
        return data || [];
      }));
      return chunks.flat();
    }));
    scheduleGroups.push(...batch);
  }

  const tourMap = new Map((tours || []).map((tour: any) => [tour.id, tour]));
  const availabilityByKey = new Map<string, any>();
  scheduleGroups.forEach((group) => group.forEach((slot: any) => {
    availabilityByKey.set(`${slot.tour_id}_${String(slot.date).slice(0, 10)}`, slot);
  }));

  return rows.map((row: any) => {
    const tour = tourMap.get(row.tour_id);
    const authoritative = availabilityByKey.get(`${row.tour_id}_${String(row.date).slice(0, 10)}`);
    const status: AvailabilitySlot['status'] =
      authoritative?.status === 'available'
        ? 'available'
        : authoritative?.status === 'sold_out'
          ? 'sold_out'
          : 'unavailable';
    const maxCapacity = Math.max(0, Number(authoritative?.max_capacity) || 0);
    const bookedCount = Math.max(0, Number(authoritative?.booked_count) || 0);
    const remainingCapacity = Math.max(0, Number(authoritative?.remaining_capacity) || 0);

    return {
      id: row.id,
      tourId: row.tour_id,
      tourTitle: tour?.title || 'Tour record unavailable',
      date: String(row.date).slice(0, 10),
      maxCapacity,
      bookedCount,
      remainingCapacity,
      status,
      departureTime: authoritative?.departure_time || tour?.departure_time || '',
      notes: authoritative?.notes ?? row.notes ?? null,
      isBlackout: Boolean(authoritative?.is_blackout ?? row.is_blackout),
    };
  });
}

export async function updateAvailabilitySlot(
  tourId: string,
  date: string,
  updates: Partial<AvailabilitySlot>
): Promise<boolean> {
  if (!isSupabaseConfigured()) {
    throw new Error('Supabase is not configured; availability changes were not saved.');
  }

  const { data: existing, error: readError } = await supabase
    .from('tour_availability')
    .select('max_capacity,booked_count,status,notes,is_blackout')
    .eq('tour_id', tourId)
    .eq('date', date)
    .maybeSingle();

  if (readError) throw new Error(formatSupabaseError(readError));

  const maxCapacity = Math.max(
    0,
    Number(updates.maxCapacity ?? existing?.max_capacity) || 0
  );
  const bookedCount = Math.max(0, Number(existing?.booked_count) || 0);
  const status = updates.status ?? existing?.status ?? 'unavailable';
  const isBlackout = updates.isBlackout ?? (updates.status !== undefined ? status === 'unavailable' : Boolean(existing?.is_blackout));

  if (maxCapacity < bookedCount) {
    throw new Error('Capacity cannot be reduced below the number of passengers already booked.');
  }
  if (status === 'available' && maxCapacity <= bookedCount) {
    throw new Error('A date needs an explicit capacity greater than its booked count before it can be opened.');
  }
  if (status === 'unavailable' && !updates.notes?.trim() && !existing?.notes?.trim()) {
    throw new Error('A verified operational reason is required before marking a date unavailable.');
  }

  const { data, error } = await supabase
    .from('tour_availability')
    .upsert({
      tour_id: tourId,
      date,
      max_capacity: maxCapacity,
      status,
      is_blackout: isBlackout,
      notes: updates.notes ?? existing?.notes ?? 'Manual override: updated by operations',
    }, { onConflict: 'tour_id,date' })
    .select('tour_id')
    .single();

  if (error) throw new Error(formatSupabaseError(error));
  if (!data?.tour_id) throw new Error('Availability update was not confirmed by the database.');
  return true;
}

export async function setBlackoutDate(
  tourId: string,
  date: string,
  isBlackout: boolean,
  notes?: string
): Promise<boolean> {
  if (!isSupabaseConfigured()) {
    throw new Error('Supabase is not configured; blackout changes were not saved.');
  }
  if (isBlackout && !notes?.trim()) {
    throw new Error('A verified operational reason is required before blacking out a date.');
  }

  const { data: existing, error: readError } = await supabase
    .from('tour_availability')
    .select('max_capacity,booked_count')
    .eq('tour_id', tourId)
    .eq('date', date)
    .maybeSingle();

  if (readError) throw new Error(formatSupabaseError(readError));

  const maxCapacity = Math.max(0, Number(existing?.max_capacity) || 0);
  const bookedCount = Math.max(0, Number(existing?.booked_count) || 0);
  if (!isBlackout && maxCapacity <= bookedCount) {
    throw new Error('This date cannot be reopened until an actual capacity greater than its booked count is configured.');
  }

  const { data, error } = await supabase
    .from('tour_availability')
    .upsert({
      tour_id: tourId,
      date,
      max_capacity: maxCapacity,
      status: isBlackout ? 'unavailable' : 'available',
      is_blackout: isBlackout,
      notes: isBlackout
        ? `Manual blackout: ${notes!.trim()}`
        : `Manual override: ${notes?.trim() || 'Reopened by operations'}`,
    }, { onConflict: 'tour_id,date' })
    .select('tour_id')
    .single();

  if (error) throw new Error(formatSupabaseError(error));
  if (!data?.tour_id) throw new Error('The blackout change was not confirmed by the database.');
  return true;
}

// ==============================================================================
// 8. WEATHER TELEMETRY (LIVE OPEN-METEO WITH 'WEATHER UNAVAILABLE' FALLBACK)
// ==============================================================================

/**
 * Fetches real marine weather for Red Sea (Hurghada / Giftun).
 * Per prompt requirements:
 * "Important: Do not invent weather.
 *  If a weather provider is not connected: show 'Weather unavailable'."
 */
export async function getMaritimeWeather(dateTarget?: string): Promise<WeatherInfo> {
  const now = new Date();
  const date = dateTarget || `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

  let bulletin: DbWeatherBulletin | null = null;
  if (isSupabaseConfigured()) {
    const { data, error } = await supabase
      .from('weather_bulletins')
      .select('*')
      .order('bulletin_date', { ascending: false })
      .limit(30);

    if (error) {
      console.warn('Unable to load operator weather bulletins:', error);
    } else {
      bulletin = (data || []).find((item: any) => String(item.bulletin_date || '').split('T')[0] === date) || null;
    }
  }

  let airTemperatureC: number | null = null;
  let liveWindKnots: number | null = null;
  let liveWindDirection: string | null = null;
  let liveSwellHeightM: number | null = null;

  try {
    const lat = 27.2579;
    const lon = 33.8116;
    const [weatherResult, marineResult] = await Promise.allSettled([
      fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,wind_speed_10m,wind_direction_10m&wind_speed_unit=kn&timezone=Africa/Cairo`,
        { signal: AbortSignal.timeout(5000) }
      ),
      fetch(
        `https://marine-api.open-meteo.com/v1/marine?latitude=${lat}&longitude=${lon}&current=wave_height&timezone=Africa/Cairo`,
        { signal: AbortSignal.timeout(5000) }
      ),
    ]);

    if (weatherResult.status === 'fulfilled' && weatherResult.value.ok) {
      const data = await weatherResult.value.json();
      const current = data.current || {};
      if (current.temperature_2m !== null && current.temperature_2m !== undefined) {
        airTemperatureC = Number(current.temperature_2m);
      }
      if (current.wind_speed_10m !== null && current.wind_speed_10m !== undefined) {
        liveWindKnots = Number(current.wind_speed_10m);
      }
      if (current.wind_direction_10m !== null && current.wind_direction_10m !== undefined) {
        const direction = Number(current.wind_direction_10m);
        const labels = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
        liveWindDirection = labels[Math.round(direction / 45) % 8];
      }
    }

    if (marineResult.status === 'fulfilled' && marineResult.value.ok) {
      const data = await marineResult.value.json();
      const height = data.current?.wave_height;
      if (height !== null && height !== undefined) liveSwellHeightM = Number(height);
    }
  } catch (error) {
    console.warn('Live marine forecast unavailable:', error);
  }

  const bulletinNumber = (value: unknown): number | null =>
    value === null || value === undefined || value === '' || Number.isNaN(Number(value))
      ? null
      : Number(value);
  const bulletinWind = bulletin ? bulletinNumber(bulletin.wind_speed_knots) : null;
  const bulletinSwell = bulletin ? bulletinNumber(bulletin.swell_height_m) : null;
  const bulletinAvailable = Boolean(bulletin);
  const bulletinHasMeasurements = Boolean(bulletin && (
    bulletinWind !== null || bulletinSwell !== null ||
    bulletinNumber(bulletin.air_temperature_c) !== null ||
    bulletinNumber(bulletin.water_temperature_c) !== null
  ));
  const liveAvailable =
    airTemperatureC !== null ||
    liveWindKnots !== null ||
    liveSwellHeightM !== null;

  const isAvailable = bulletinHasMeasurements || liveAvailable;
  const windSpeedKnots = liveWindKnots ?? bulletinWind;
  const swellHeightM = liveSwellHeightM ?? bulletinSwell;

  return {
    connected: isAvailable,
    provider: liveAvailable && bulletinAvailable
      ? 'Open-Meteo + operator bulletin'
      : liveAvailable
        ? 'Open-Meteo forecast'
        : bulletinAvailable
          ? 'Operator-recorded bulletin'
          : 'Unavailable',
    isAvailable,
    harborLocation: bulletin?.harbor_location || 'Hurghada Marina & Giftun Marine Reserve',
    waterTemperatureC: bulletin ? bulletinNumber(bulletin.water_temperature_c) : null,
    airTemperatureC: airTemperatureC ?? (bulletin ? bulletinNumber(bulletin.air_temperature_c) : null),
    swellHeightM,
    windSpeedKnots,
    windDirection: liveWindDirection ?? bulletin?.wind_direction ?? null,
    visibilityMeters: bulletin ? bulletinNumber(bulletin.visibility_meters) : null,
    // Forecast data cannot establish official harbor or Coast Guard clearance.
    coastGuardCleared: bulletin?.coast_guard_cleared ?? null,
    advisoryNotes: bulletin?.advisory_notes || (
      liveAvailable
        ? 'Live forecast measurements only. Official port clearance has not been verified; confirm sailing permission with the harbor authority.'
        : 'No live weather measurements or operator-recorded port bulletin are available for this date.'
    ),
    bulletinDate: bulletin ? String(bulletin.bulletin_date).split('T')[0] : date,
    message: isAvailable ? undefined : 'Weather feed and operator-recorded harbor bulletin are unavailable.',
  };
}

export async function listWeatherBulletins(): Promise<DbWeatherBulletin[]> {
  if (!isSupabaseConfigured()) {
    if (!import.meta.env.DEV) throw new Error('Supabase is not configured; operator weather bulletins cannot be loaded in production.');
    return [];
  }
  const { data, error } = await supabase
    .from('weather_bulletins')
    .select('*')
    .order('bulletin_date', { ascending: false });
  if (error) throw new Error(formatSupabaseError(error));
  return (data || []) as DbWeatherBulletin[];
}

export async function getLatestWeatherBulletin(): Promise<DbWeatherBulletin | null> {
  const bulletins = await listWeatherBulletins();
  return bulletins.length > 0 ? bulletins[0] : null;
}

export async function createWeatherBulletin(
  bulletin: Partial<DbWeatherBulletin>
): Promise<DbWeatherBulletin> {
  const requiredText = [bulletin.harbor_location, bulletin.wind_direction, bulletin.advisory_notes];
  const requiredNumbers = [
    bulletin.water_temperature_c,
    bulletin.air_temperature_c,
    bulletin.swell_height_m,
    bulletin.wind_speed_knots,
    bulletin.visibility_meters,
  ];

  if (!bulletin.bulletin_date || requiredText.some((value) => !String(value || '').trim())) {
    throw new Error('Harbor, wind direction, bulletin date, and advisory notes are required.');
  }
  if (requiredNumbers.some((value) => value === null || value === undefined || !Number.isFinite(Number(value)))) {
    throw new Error('Enter actual measured values for water temperature, air temperature, swell, wind speed, and visibility.');
  }
  if (typeof bulletin.coast_guard_cleared !== 'boolean') {
    throw new Error('Select the port authority clearance status explicitly. It cannot be inferred from weather data.');
  }

  const waterTemperature = Number(bulletin.water_temperature_c);
  const airTemperature = Number(bulletin.air_temperature_c);
  const swellHeight = Number(bulletin.swell_height_m);
  const windSpeed = Number(bulletin.wind_speed_knots);
  const visibility = Number(bulletin.visibility_meters);
  if (waterTemperature < 0 || waterTemperature > 40 ||
      airTemperature < -20 || airTemperature > 60 ||
      swellHeight < 0 || swellHeight > 20 ||
      windSpeed < 0 || windSpeed > 100 ||
      visibility <= 0 || visibility > 100000) {
    throw new Error('One or more weather measurements are outside the accepted physical range. Check the units and values.');
  }

  if (!isSupabaseConfigured()) {
    throw new Error('Supabase is not configured; the harbor bulletin was not saved.');
  }

  const payload = {
    harbor_location: String(bulletin.harbor_location).trim(),
    water_temperature_c: Number(bulletin.water_temperature_c),
    air_temperature_c: Number(bulletin.air_temperature_c),
    swell_height_m: Number(bulletin.swell_height_m),
    wind_speed_knots: Number(bulletin.wind_speed_knots),
    wind_direction: String(bulletin.wind_direction).trim(),
    visibility_meters: Math.floor(Number(bulletin.visibility_meters)),
    coast_guard_cleared: bulletin.coast_guard_cleared,
    advisory_notes: String(bulletin.advisory_notes).trim(),
    bulletin_date: bulletin.bulletin_date,
    provider: 'operator_manual',
    is_available: true,
  };

  const { data, error } = await supabase
    .from('weather_bulletins')
    .insert(payload)
    .select()
    .single();

  if (error) throw new Error(formatSupabaseError(error));
  if (!data) throw new Error('The weather bulletin was not returned after saving.');
  return data as DbWeatherBulletin;
}

// ------------------------------------------------------------------------------
// Legacy bridge for assignments
// ------------------------------------------------------------------------------
export async function listAssignments(dateTarget?: string): Promise<OperationalAssignment[]> {
  const departures = await getTodayDepartures(dateTarget);
  return departures.map((d) => ({
    id: d.id,
    tourId: d.tourId,
    tourTitle: d.tourTitle,
    date: d.date,
    departureTime: d.departureTime,
    vesselId: d.vesselId,
    vesselName: d.vesselName,
    guideId: d.guideId,
    guideName: d.guideName,
    captainId: d.captainId,
    captainName: d.captainName,
    driverId: d.driverId,
    driverName: d.driverName,
    crewIds: d.crewIds,
    status: d.operationalStatus,
    notes: d.notes,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }));
}

/**
 * Authoritative customer-facing bridge:
 * Loads authoritative departure details (vessel, guide, boarding status, harbor berth)
 * directly from operations for a customer's specific booking.
 */
export async function getAuthoritativeDepartureForBooking(
  bookingReference: string,
  tourId: string,
  date: string
): Promise<{
  departure: OperationalDeparture | null;
  manifestItem: PassengerManifestItem | null;
  pickupItem: PickupScheduleItem | null;
}> {
  const departures = await getTodayDepartures(date);
  const matched =
    departures.find((d) => d.tourId === tourId) ||
    departures.find((d) => d.bookingsCount > 0) ||
    departures[0] ||
    null;

  let manifestItem: PassengerManifestItem | null = null;
  if (matched) {
    const manifest = await getPassengerManifest(date, tourId);
    manifestItem = manifest.find((m) => m.bookingReference === bookingReference) || null;
  }

  const pickups = await getDailyPickupSchedule(date);
  const pickupItem = pickups.find((p) => p.bookingReference === bookingReference) || null;

  return {
    departure: matched,
    manifestItem,
    pickupItem,
  };
}
