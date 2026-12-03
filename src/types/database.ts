// ==============================================================================
// SUPABASE DATABASE TYPE DEFINITIONS
// Strongly typed interfaces matching the PostgreSQL schema
// ==============================================================================

import type { Tables as GeneratedTables } from './database.types';

export type { Database, Json, Tables, TablesInsert, TablesUpdate } from './database.types';

export type UserRole = 'admin' | 'super_admin' | 'manager' | 'staff' | 'customer';

export type TourStatus = 'draft' | 'published' | 'archived';
export type TourType = 'Shared' | 'Private';
export type DurationCategory = 'Half Day' | 'Full Day' | 'Multi Day' | 'Unspecified';

export type DbProfile = GeneratedTables<'profiles'>;

export type DbDestination = GeneratedTables<'destinations'>;

export type DbCategory = GeneratedTables<'categories'>;

export type DbTour = GeneratedTables<'tours'>;

export type DbTourImage = GeneratedTables<'tour_images'>;

export type DbTourVideo = GeneratedTables<'tour_videos'>;

export type DbTourItinerary = GeneratedTables<'tour_itinerary'>;

export type DbTourInclusion = GeneratedTables<'tour_inclusions'>;

export type DbTourExclusion = GeneratedTables<'tour_exclusions'>;

export type DbTourHighlight = GeneratedTables<'tour_highlights'>;

export type DbTourFaq = GeneratedTables<'tour_faqs'>;

export type DbPickupLocation = GeneratedTables<'pickup_locations'>;

export type DbTourExtra = GeneratedTables<'tour_extras'>;

export type DbTourAvailability = GeneratedTables<'tour_availability'>;

export type DbCustomer = GeneratedTables<'customers'>;

// Exact live PostgreSQL row shape; use this alias rather than duplicating booking columns.
export type DbBooking = GeneratedTables<'bookings'>;

export type DbBookingExtra = GeneratedTables<'booking_extras'>;

export type DbReview = GeneratedTables<'reviews'>;

export type DbSeoMetadata = GeneratedTables<'seo_metadata'>;

export type DbSiteSetting = GeneratedTables<'site_settings'>;

export type DbAuditLog = GeneratedTables<'audit_logs'>;

export type DbCoupon = GeneratedTables<'coupons'>;

export type DbBookingPassenger = GeneratedTables<'booking_passengers'>;

export type DbVessel = GeneratedTables<'vessels'>;

export type DbGuide = GeneratedTables<'guides'>;

export type DbInquiry = GeneratedTables<'inquiries'>;

export type DbNewsletterSubscriber = GeneratedTables<'newsletter_subscriptions'>;

export type DbPaymentTransaction = GeneratedTables<'payment_transactions'>;

export type DbFaq = GeneratedTables<'faqs'>;

export type DbWeatherBulletin = GeneratedTables<'weather_bulletins'>;

// Database Views
export interface DbViewToursCatalog {
  id: string;
  title: string;
  slug: string;
  short_description: string | null;
  duration: string;
  duration_type: DurationCategory;
  duration_hours: number;
  tour_type: TourType;
  price: number;
  child_price: number | null;
  currency: string;
  rating: number;
  review_count: number;
  badge: string | null;
  featured: boolean;
  departure_time: string | null;
  cancellation_policy: string | null;
  pickup_available: boolean;
  destination_id: string | null;
  destination_name: string | null;
  destination_slug: string | null;
  primary_image: string | null;
  categories: string[];
}

export interface DbViewBookingsDetailed {
  booking_id: string;
  booking_reference: string;
  booking_date: string;
  booking_status: string;
  payment_status: string;
  payment_method: string;
  adult_count: number;
  child_count: number;
  infant_count: number;
  total_passengers: number;
  subtotal: number;
  extras_total: number;
  discount: number;
  total: number;
  currency: string;
  pickup_hotel_name: string | null;
  pickup_room_number: string | null;
  pickup_time_confirmed: string | null;
  special_requests: string | null;
  booked_at: string;
  tour_id: string;
  tour_title: string;
  tour_slug: string;
  destination_name: string | null;
  customer_id: string | null;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  customer_whatsapp: string | null;
  customer_country: string;
  pickup_area_name: string | null;
  coupon_applied: string | null;
}

export interface DbViewCoastGuardManifest {
  booking_date: string;
  excursion_name: string;
  assigned_vessel: string | null;
  vessel_registration: string | null;
  departure_harbor: string | null;
  booking_reference: string;
  passenger_name: string;
  nationality: string;
  passport_or_id_number: string | null;
  passenger_type: 'adult' | 'child' | 'infant';
  is_lead_passenger: boolean;
  pickup_hotel_name: string | null;
  pickup_room_number: string | null;
  contact_phone: string | null;
}

export interface DbViewDashboardKpis {
  total_all_time_bookings: number;
  confirmed_bookings: number;
  departures_today: number;
  total_revenue_eur: number;
  pending_cancellations: number;
  new_leads_count: number;
  active_tours_count: number;
  total_published_reviews: number;
}

// Complete aggregate tour structure for frontend rendering
export interface TourWithRelations extends DbTour {
  destination?: DbDestination | null;
  categories?: DbCategory[];
  images: DbTourImage[];
  videos: DbTourVideo[];
  itinerary: DbTourItinerary[];
  inclusions: DbTourInclusion[];
  exclusions: DbTourExclusion[];
  highlights: DbTourHighlight[];
  faqs: DbTourFaq[];
  pickup_locations?: DbPickupLocation[];
  extras?: DbTourExtra[];
  seo?: DbSeoMetadata | null;
}

// ------------------------------------------------------------------------------
// Audit Logs & Security Records
// ------------------------------------------------------------------------------
export interface DbDetailedAuditLog {
  id: string;
  user_id: string | null;
  user_email: string | null;
  user_role: UserRole | null;
  action: 'insert' | 'update' | 'delete' | 'login' | 'logout' | 'cancel_booking' | 'confirm_booking' | 'refund';
  entity_type: 'booking' | 'tour' | 'destination' | 'customer' | 'inquiry' | 'profile' | 'settings';
  entity_id: string | null;
  old_values: Record<string, any> | null;
  new_values: Record<string, any> | null;
  ip_address: string | null;
  user_agent: string | null;
  created_at: string;
}

export interface DbInquiryRecord {
  id: string;
  ticket_number: string;
  customer_name: string;
  email: string;
  phone: string | null;
  whatsapp_number: string | null;
  country: string | null;
  tour_id: string | null;
  tour_slug: string | null;
  tour_title: string | null;
  preferred_date: string | null;
  number_of_guests: number | null;
  inquiry_type: 'custom_tour' | 'private_yacht' | 'group_booking' | 'general_question' | 'support';
  message: string;
  status: 'new' | 'in_progress' | 'responded' | 'converted' | 'archived';
  admin_notes: string | null;
  assigned_to_user_id: string | null;
  created_at: string;
  updated_at: string;
}

export type PermissionAction =
  | 'tours:read'
  | 'tours:create'
  | 'tours:edit'
  | 'tours:delete'
  | 'bookings:read'
  | 'bookings:create'
  | 'bookings:edit'
  | 'bookings:cancel'
  | 'customers:read'
  | 'customers:export'
  | 'inquiries:manage'
  | 'analytics:view'
  | 'settings:manage';

// ------------------------------------------------------------------------------
// Media Assets Management (Supabase Storage Metadata)
// ------------------------------------------------------------------------------
export type DbMediaAsset = GeneratedTables<'media_assets'>;

