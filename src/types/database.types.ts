export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      access_permissions: {
        Row: {
          action: string
          created_at: string
          description: string
          id: string
          module: string
          permission_key: string
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string
          description?: string
          id?: string
          module: string
          permission_key: string
        }
        Update: {
          action?: string
          created_at?: string
          description?: string
          id?: string
          module?: string
          permission_key?: string
        }
        Relationships: []
      }
      access_roles: {
        Row: {
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          is_system: boolean
          name: string
          slug: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          is_system?: boolean
          name: string
          slug: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          is_system?: boolean
          name?: string
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
      audit_logs: {
        Row: {
          action: string
          created_at: string
          entity_id: string | null
          entity_type: string
          id: string
          new_data: Json | null
          old_data: Json | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string
          entity_id?: string | null
          entity_type: string
          id?: string
          new_data?: Json | null
          old_data?: Json | null
          user_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string
          entity_id?: string | null
          entity_type?: string
          id?: string
          new_data?: Json | null
          old_data?: Json | null
          user_id?: string | null
        }
        Relationships: []
      }
      automation_events: {
        Row: {
          actions_triggered: Json | null
          created_at: string
          entity_id: string | null
          entity_type: string | null
          error_message: string | null
          event_name: string
          id: string
          payload: NonNullable<Json>
          processed: boolean
          processed_at: string | null
        }
        ComputedFields: never
        Insert: {
          actions_triggered?: Json | null
          created_at?: string
          entity_id?: string | null
          entity_type?: string | null
          error_message?: string | null
          event_name: string
          id?: string
          payload?: NonNullable<Json>
          processed?: boolean
          processed_at?: string | null
        }
        Update: {
          actions_triggered?: Json | null
          created_at?: string
          entity_id?: string | null
          entity_type?: string | null
          error_message?: string | null
          event_name?: string
          id?: string
          payload?: NonNullable<Json>
          processed?: boolean
          processed_at?: string | null
        }
        Relationships: []
      }
      blog_categories: {
        Row: {
          created_at: string
          description: string | null
          id: string
          name: string
          slug: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          name: string
          slug: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          slug?: string
        }
        Relationships: []
      }
      blog_posts: {
        Row: {
          author_name: string
          category_id: string | null
          content: string
          cover_image_url: string | null
          created_at: string
          excerpt: string | null
          id: string
          published_at: string | null
          reading_time_minutes: number
          seo_description: string | null
          seo_title: string | null
          slug: string
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author_name?: string
          category_id?: string | null
          content?: string
          cover_image_url?: string | null
          created_at?: string
          excerpt?: string | null
          id?: string
          published_at?: string | null
          reading_time_minutes?: number
          seo_description?: string | null
          seo_title?: string | null
          slug: string
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          author_name?: string
          category_id?: string | null
          content?: string
          cover_image_url?: string | null
          created_at?: string
          excerpt?: string | null
          id?: string
          published_at?: string | null
          reading_time_minutes?: number
          seo_description?: string | null
          seo_title?: string | null
          slug?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "blog_posts_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "blog_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      booking_extras: {
        Row: {
          booking_id: string
          created_at: string
          currency: string
          description: string | null
          extra_id: string | null
          id: string
          name: string
          pricing_type: string
          quantity: number
          total_price: number
          unit_price: number
        }
        ComputedFields: never
        Insert: {
          booking_id: string
          created_at?: string
          currency?: string
          description?: string | null
          extra_id?: string | null
          id?: string
          name: string
          pricing_type?: string
          quantity?: number
          total_price: number
          unit_price: number
        }
        Update: {
          booking_id?: string
          created_at?: string
          currency?: string
          description?: string | null
          extra_id?: string | null
          id?: string
          name?: string
          pricing_type?: string
          quantity?: number
          total_price?: number
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "booking_extras_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "booking_extras_extra_id_fkey"
            columns: ["extra_id"]
            isOneToOne: false
            referencedRelation: "tour_extras"
            referencedColumns: ["id"]
          },
        ]
      }
      booking_lifecycle_events: {
        Row: {
          amount: number | null
          booking_id: string
          created_at: string
          currency: string | null
          event_key: string
          event_type: string
          id: string
          metadata: NonNullable<Json>
          new_status: string | null
          occurred_at: string
          previous_status: string | null
          source_record_id: string
          source_table: string
        }
        ComputedFields: never
        Insert: {
          amount?: number | null
          booking_id: string
          created_at?: string
          currency?: string | null
          event_key: string
          event_type: string
          id?: string
          metadata?: NonNullable<Json>
          new_status?: string | null
          occurred_at?: string
          previous_status?: string | null
          source_record_id: string
          source_table: string
        }
        Update: {
          amount?: number | null
          booking_id?: string
          created_at?: string
          currency?: string | null
          event_key?: string
          event_type?: string
          id?: string
          metadata?: NonNullable<Json>
          new_status?: string | null
          occurred_at?: string
          previous_status?: string | null
          source_record_id?: string
          source_table?: string
        }
        Relationships: [
          {
            foreignKeyName: "booking_lifecycle_events_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      booking_passengers: {
        Row: {
          booking_id: string
          created_at: string
          date_of_birth: string | null
          full_name: string
          gender: string | null
          id: string
          is_lead: boolean | null
          is_lead_passenger: boolean
          nationality: string | null
          passenger_index: number
          passenger_type: string
          passport_or_id_number: string | null
          phone: string | null
          pickup_location: string | null
          special_requests: string | null
        }
        ComputedFields: never
        Insert: {
          booking_id: string
          created_at?: string
          date_of_birth?: string | null
          full_name: string
          gender?: string | null
          id?: string
          is_lead?: boolean | null
          is_lead_passenger?: boolean
          nationality?: string | null
          passenger_index: number
          passenger_type?: string
          passport_or_id_number?: string | null
          phone?: string | null
          pickup_location?: string | null
          special_requests?: string | null
        }
        Update: {
          booking_id?: string
          created_at?: string
          date_of_birth?: string | null
          full_name?: string
          gender?: string | null
          id?: string
          is_lead?: boolean | null
          is_lead_passenger?: boolean
          nationality?: string | null
          passenger_index?: number
          passenger_type?: string
          passport_or_id_number?: string | null
          phone?: string | null
          pickup_location?: string | null
          special_requests?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "booking_passengers_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      bookings: {
        Row: {
          adult_count: number
          assigned_guide_id: string | null
          assigned_vessel_id: string | null
          booking_date: string
          booking_kind: string
          booking_reference: string
          cancellation_previous_status: string | null
          cancellation_reason: string | null
          cancellation_requested_at: string | null
          child_count: number
          created_at: string
          currency: string
          customer_id: string | null
          customer_locale: string
          departure_id: string | null
          discount: number
          driver_vehicle: string | null
          exclusive_departure_id: string | null
          extras_total: number
          id: string
          idempotency_key: string | null
          idempotency_payload: Json | null
          infant_count: number
          operational_status: string | null
          payment_method: string
          payment_status: string
          pickup_hotel_name: string | null
          pickup_location_id: string | null
          pickup_room_number: string | null
          pickup_status: string | null
          pickup_time: string | null
          special_requests: string | null
          status: string
          subtotal: number
          total: number
          tour_id: string
          tour_language: string | null
          unit_price_adult: number
          unit_price_child: number
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          adult_count?: number
          assigned_guide_id?: string | null
          assigned_vessel_id?: string | null
          booking_date: string
          booking_kind?: string
          booking_reference: string
          cancellation_previous_status?: string | null
          cancellation_reason?: string | null
          cancellation_requested_at?: string | null
          child_count?: number
          created_at?: string
          currency?: string
          customer_id?: string | null
          customer_locale?: string
          departure_id?: string | null
          discount?: number
          driver_vehicle?: string | null
          exclusive_departure_id?: string | null
          extras_total?: number
          id?: string
          idempotency_key?: string | null
          idempotency_payload?: Json | null
          infant_count?: number
          operational_status?: string | null
          payment_method?: string
          payment_status?: string
          pickup_hotel_name?: string | null
          pickup_location_id?: string | null
          pickup_room_number?: string | null
          pickup_status?: string | null
          pickup_time?: string | null
          special_requests?: string | null
          status?: string
          subtotal?: number
          total?: number
          tour_id: string
          tour_language?: string | null
          unit_price_adult?: number
          unit_price_child?: number
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          adult_count?: number
          assigned_guide_id?: string | null
          assigned_vessel_id?: string | null
          booking_date?: string
          booking_kind?: string
          booking_reference?: string
          cancellation_previous_status?: string | null
          cancellation_reason?: string | null
          cancellation_requested_at?: string | null
          child_count?: number
          created_at?: string
          currency?: string
          customer_id?: string | null
          customer_locale?: string
          departure_id?: string | null
          discount?: number
          driver_vehicle?: string | null
          exclusive_departure_id?: string | null
          extras_total?: number
          id?: string
          idempotency_key?: string | null
          idempotency_payload?: Json | null
          infant_count?: number
          operational_status?: string | null
          payment_method?: string
          payment_status?: string
          pickup_hotel_name?: string | null
          pickup_location_id?: string | null
          pickup_room_number?: string | null
          pickup_status?: string | null
          pickup_time?: string | null
          special_requests?: string | null
          status?: string
          subtotal?: number
          total?: number
          tour_id?: string
          tour_language?: string | null
          unit_price_adult?: number
          unit_price_child?: number
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bookings_assigned_guide_id_fkey"
            columns: ["assigned_guide_id"]
            isOneToOne: false
            referencedRelation: "guides"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_assigned_vessel_id_fkey"
            columns: ["assigned_vessel_id"]
            isOneToOne: false
            referencedRelation: "vessels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_departure_id_fkey"
            columns: ["departure_id"]
            isOneToOne: false
            referencedRelation: "departures"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_exclusive_departure_id_fkey"
            columns: ["exclusive_departure_id"]
            isOneToOne: false
            referencedRelation: "exclusive_departures"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_pickup_location_id_fkey"
            columns: ["pickup_location_id"]
            isOneToOne: false
            referencedRelation: "pickup_locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_tour_id_fkey"
            columns: ["tour_id"]
            isOneToOne: false
            referencedRelation: "tours"
            referencedColumns: ["id"]
          },
        ]
      }
      categories: {
        Row: {
          created_at: string
          description: string | null
          icon_name: string | null
          id: string
          image: string | null
          name: string
          seo_description: string | null
          seo_keywords: string[] | null
          seo_title: string | null
          slug: string
          sort_order: number
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          icon_name?: string | null
          id?: string
          image?: string | null
          name: string
          seo_description?: string | null
          seo_keywords?: string[] | null
          seo_title?: string | null
          slug: string
          sort_order?: number
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          icon_name?: string | null
          id?: string
          image?: string | null
          name?: string
          seo_description?: string | null
          seo_keywords?: string[] | null
          seo_title?: string | null
          slug?: string
          sort_order?: number
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      communication_messages: {
        Row: {
          automation_event_id: string | null
          booking_id: string | null
          booking_reference: string | null
          channel: string
          content: string
          created_at: string
          customer_id: string | null
          customer_name: string | null
          delivered_at: string | null
          failure_reason: string | null
          id: string
          inquiry_id: string | null
          lead_id: string | null
          opened_at: string | null
          provider_message_id: string | null
          provider_name: string | null
          provider_status_at: string | null
          read_at: string | null
          recipient_address: string
          sent_at: string | null
          staff_id: string | null
          staff_name: string
          status: string
          subject: string | null
          task_id: string | null
          template_key: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          automation_event_id?: string | null
          booking_id?: string | null
          booking_reference?: string | null
          channel: string
          content: string
          created_at?: string
          customer_id?: string | null
          customer_name?: string | null
          delivered_at?: string | null
          failure_reason?: string | null
          id?: string
          inquiry_id?: string | null
          lead_id?: string | null
          opened_at?: string | null
          provider_message_id?: string | null
          provider_name?: string | null
          provider_status_at?: string | null
          read_at?: string | null
          recipient_address: string
          sent_at?: string | null
          staff_id?: string | null
          staff_name?: string
          status?: string
          subject?: string | null
          task_id?: string | null
          template_key?: string | null
          updated_at?: string
        }
        Update: {
          automation_event_id?: string | null
          booking_id?: string | null
          booking_reference?: string | null
          channel?: string
          content?: string
          created_at?: string
          customer_id?: string | null
          customer_name?: string | null
          delivered_at?: string | null
          failure_reason?: string | null
          id?: string
          inquiry_id?: string | null
          lead_id?: string | null
          opened_at?: string | null
          provider_message_id?: string | null
          provider_name?: string | null
          provider_status_at?: string | null
          read_at?: string | null
          recipient_address?: string
          sent_at?: string | null
          staff_id?: string | null
          staff_name?: string
          status?: string
          subject?: string | null
          task_id?: string | null
          template_key?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "communication_messages_automation_event_id_fkey"
            columns: ["automation_event_id"]
            isOneToOne: false
            referencedRelation: "automation_events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "communication_messages_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "communication_messages_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "communication_messages_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "communication_messages_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      communication_templates: {
        Row: {
          body_text: string
          channel: string
          created_at: string
          id: string
          is_active: boolean
          locale: string
          name: string
          subject: string | null
          template_key: string
          updated_at: string
          variables: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          body_text: string
          channel?: string
          created_at?: string
          id?: string
          is_active?: boolean
          locale?: string
          name: string
          subject?: string | null
          template_key: string
          updated_at?: string
          variables?: NonNullable<Json>
        }
        Update: {
          body_text?: string
          channel?: string
          created_at?: string
          id?: string
          is_active?: boolean
          locale?: string
          name?: string
          subject?: string | null
          template_key?: string
          updated_at?: string
          variables?: NonNullable<Json>
        }
        Relationships: []
      }
      content_translations: {
        Row: {
          content: NonNullable<Json>
          created_at: string
          entity_key: string
          entity_type: string
          id: string
          locale: string
          published_at: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          seo_description: string | null
          seo_title: string | null
          source_checksum: string | null
          summary: string | null
          title: string | null
          translated_slug: string | null
          translation_state: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          content?: NonNullable<Json>
          created_at?: string
          entity_key: string
          entity_type: string
          id?: string
          locale: string
          published_at?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          seo_description?: string | null
          seo_title?: string | null
          source_checksum?: string | null
          summary?: string | null
          title?: string | null
          translated_slug?: string | null
          translation_state?: string
          updated_at?: string
        }
        Update: {
          content?: NonNullable<Json>
          created_at?: string
          entity_key?: string
          entity_type?: string
          id?: string
          locale?: string
          published_at?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          seo_description?: string | null
          seo_title?: string | null
          source_checksum?: string | null
          summary?: string | null
          title?: string | null
          translated_slug?: string | null
          translation_state?: string
          updated_at?: string
        }
        Relationships: []
      }
      coupons: {
        Row: {
          code: string
          created_at: string
          description: string | null
          discount_type: string
          discount_value: number
          id: string
          is_active: boolean
          max_discount: number | null
          min_spend: number | null
          times_used: number
          updated_at: string
          usage_limit: number | null
          valid_from: string | null
          valid_until: string | null
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          description?: string | null
          discount_type: string
          discount_value: number
          id?: string
          is_active?: boolean
          max_discount?: number | null
          min_spend?: number | null
          times_used?: number
          updated_at?: string
          usage_limit?: number | null
          valid_from?: string | null
          valid_until?: string | null
        }
        Update: {
          code?: string
          created_at?: string
          description?: string | null
          discount_type?: string
          discount_value?: number
          id?: string
          is_active?: boolean
          max_discount?: number | null
          min_spend?: number | null
          times_used?: number
          updated_at?: string
          usage_limit?: number | null
          valid_from?: string | null
          valid_until?: string | null
        }
        Relationships: []
      }
      crm_activities: {
        Row: {
          actor: string
          booking_id: string | null
          created_at: string
          customer_id: string | null
          description: string | null
          event_type: string
          id: string
          is_system_generated: boolean
          lead_id: string | null
          metadata: Json | null
          staff_name: string | null
          title: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          actor?: string
          booking_id?: string | null
          created_at?: string
          customer_id?: string | null
          description?: string | null
          event_type: string
          id?: string
          is_system_generated?: boolean
          lead_id?: string | null
          metadata?: Json | null
          staff_name?: string | null
          title: string
          user_id?: string | null
        }
        Update: {
          actor?: string
          booking_id?: string | null
          created_at?: string
          customer_id?: string | null
          description?: string | null
          event_type?: string
          id?: string
          is_system_generated?: boolean
          lead_id?: string | null
          metadata?: Json | null
          staff_name?: string | null
          title?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "crm_activities_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crm_activities_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crm_activities_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crm_activities_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      crm_communications: {
        Row: {
          booking_id: string | null
          channel: string
          content: string | null
          created_at: string
          customer_id: string | null
          customer_name: string | null
          direction: string
          id: string
          lead_id: string | null
          staff_id: string | null
          staff_name: string
          summary: string
        }
        ComputedFields: never
        Insert: {
          booking_id?: string | null
          channel?: string
          content?: string | null
          created_at?: string
          customer_id?: string | null
          customer_name?: string | null
          direction?: string
          id?: string
          lead_id?: string | null
          staff_id?: string | null
          staff_name?: string
          summary: string
        }
        Update: {
          booking_id?: string | null
          channel?: string
          content?: string | null
          created_at?: string
          customer_id?: string | null
          customer_name?: string | null
          direction?: string
          id?: string
          lead_id?: string | null
          staff_id?: string | null
          staff_name?: string
          summary?: string
        }
        Relationships: [
          {
            foreignKeyName: "crm_communications_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crm_communications_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crm_communications_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crm_communications_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      crm_conversations: {
        Row: {
          booking_id: string | null
          channel: string
          created_at: string
          customer_id: string | null
          direction: string
          error_details: string | null
          id: string
          lead_id: string | null
          message_body: string
          metadata: Json | null
          provider: string
          provider_message_id: string | null
          provider_status: string
          recipient_identifier: string
          sender_identifier: string
          staff_id: string | null
          staff_name: string
          subject: string | null
        }
        ComputedFields: never
        Insert: {
          booking_id?: string | null
          channel: string
          created_at?: string
          customer_id?: string | null
          direction: string
          error_details?: string | null
          id?: string
          lead_id?: string | null
          message_body: string
          metadata?: Json | null
          provider?: string
          provider_message_id?: string | null
          provider_status?: string
          recipient_identifier: string
          sender_identifier: string
          staff_id?: string | null
          staff_name?: string
          subject?: string | null
        }
        Update: {
          booking_id?: string | null
          channel?: string
          created_at?: string
          customer_id?: string | null
          direction?: string
          error_details?: string | null
          id?: string
          lead_id?: string | null
          message_body?: string
          metadata?: Json | null
          provider?: string
          provider_message_id?: string | null
          provider_status?: string
          recipient_identifier?: string
          sender_identifier?: string
          staff_id?: string | null
          staff_name?: string
          subject?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "crm_conversations_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crm_conversations_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crm_conversations_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crm_conversations_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      crm_lead_stages: {
        Row: {
          color: string
          created_at: string
          id: string
          is_active: boolean
          is_lost: boolean
          is_won: boolean
          label: string
          name: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          color?: string
          created_at?: string
          id?: string
          is_active?: boolean
          is_lost?: boolean
          is_won?: boolean
          label: string
          name: string
          sort_order?: number
        }
        Update: {
          color?: string
          created_at?: string
          id?: string
          is_active?: boolean
          is_lost?: boolean
          is_won?: boolean
          label?: string
          name?: string
          sort_order?: number
        }
        Relationships: []
      }
      crm_notes: {
        Row: {
          booking_id: string | null
          content: string
          created_at: string
          customer_id: string | null
          id: string
          is_pinned: boolean
          lead_id: string | null
          staff_id: string | null
          staff_name: string
        }
        ComputedFields: never
        Insert: {
          booking_id?: string | null
          content: string
          created_at?: string
          customer_id?: string | null
          id?: string
          is_pinned?: boolean
          lead_id?: string | null
          staff_id?: string | null
          staff_name?: string
        }
        Update: {
          booking_id?: string | null
          content?: string
          created_at?: string
          customer_id?: string | null
          id?: string
          is_pinned?: boolean
          lead_id?: string | null
          staff_id?: string | null
          staff_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "crm_notes_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crm_notes_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crm_notes_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crm_notes_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      crm_segments: {
        Row: {
          badge_label: string
          color: string
          created_at: string
          description: string | null
          filter_criteria: NonNullable<Json>
          icon: string
          id: string
          is_active: boolean
          name: string
          rule_type: string
          slug: string
        }
        ComputedFields: never
        Insert: {
          badge_label: string
          color?: string
          created_at?: string
          description?: string | null
          filter_criteria?: NonNullable<Json>
          icon?: string
          id?: string
          is_active?: boolean
          name: string
          rule_type: string
          slug: string
        }
        Update: {
          badge_label?: string
          color?: string
          created_at?: string
          description?: string | null
          filter_criteria?: NonNullable<Json>
          icon?: string
          id?: string
          is_active?: boolean
          name?: string
          rule_type?: string
          slug?: string
        }
        Relationships: []
      }
      crm_tags: {
        Row: {
          category: string | null
          color: string
          created_at: string
          description: string | null
          id: string
          name: string
          usage_count: number
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          color?: string
          created_at?: string
          description?: string | null
          id?: string
          name: string
          usage_count?: number
        }
        Update: {
          category?: string | null
          color?: string
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          usage_count?: number
        }
        Relationships: []
      }
      crm_tasks: {
        Row: {
          assigned_staff_id: string | null
          assigned_staff_name: string | null
          booking_id: string | null
          booking_reference: string | null
          completed_at: string | null
          completed_by: string | null
          completed_by_name: string | null
          created_at: string
          customer_id: string | null
          customer_name: string | null
          description: string | null
          due_date: string | null
          follow_up_channel: string | null
          id: string
          is_follow_up: boolean
          lead_id: string | null
          lead_name: string | null
          outcome_notes: string | null
          priority: string
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assigned_staff_id?: string | null
          assigned_staff_name?: string | null
          booking_id?: string | null
          booking_reference?: string | null
          completed_at?: string | null
          completed_by?: string | null
          completed_by_name?: string | null
          created_at?: string
          customer_id?: string | null
          customer_name?: string | null
          description?: string | null
          due_date?: string | null
          follow_up_channel?: string | null
          id?: string
          is_follow_up?: boolean
          lead_id?: string | null
          lead_name?: string | null
          outcome_notes?: string | null
          priority?: string
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          assigned_staff_id?: string | null
          assigned_staff_name?: string | null
          booking_id?: string | null
          booking_reference?: string | null
          completed_at?: string | null
          completed_by?: string | null
          completed_by_name?: string | null
          created_at?: string
          customer_id?: string | null
          customer_name?: string | null
          description?: string | null
          due_date?: string | null
          follow_up_channel?: string | null
          id?: string
          is_follow_up?: boolean
          lead_id?: string | null
          lead_name?: string | null
          outcome_notes?: string | null
          priority?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "crm_tasks_assigned_staff_id_fkey"
            columns: ["assigned_staff_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crm_tasks_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crm_tasks_completed_by_fkey"
            columns: ["completed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crm_tasks_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crm_tasks_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_communication_consent_events: {
        Row: {
          channel: string
          consent_action: string
          consent_source: string
          consent_text_version: string
          customer_id: string
          evidence_reference: string | null
          id: string
          phone_e164: string
          purpose: string
          recorded_at: string
          recorded_by: string | null
        }
        ComputedFields: never
        Insert: {
          channel: string
          consent_action: string
          consent_source: string
          consent_text_version: string
          customer_id: string
          evidence_reference?: string | null
          id?: string
          phone_e164: string
          purpose: string
          recorded_at?: string
          recorded_by?: string | null
        }
        Update: {
          channel?: string
          consent_action?: string
          consent_source?: string
          consent_text_version?: string
          customer_id?: string
          evidence_reference?: string | null
          id?: string
          phone_e164?: string
          purpose?: string
          recorded_at?: string
          recorded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "customer_communication_consent_events_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      customers: {
        Row: {
          cancelled_bookings_count: number | null
          completed_bookings_count: number | null
          country: string
          country_code: string | null
          created_at: string
          email: string
          first_booking_date: string | null
          first_name: string
          hotel: string | null
          id: string
          last_contact_at: string | null
          last_name: string
          latest_booking_date: string | null
          notes: string | null
          outstanding_amount: number | null
          phone: string
          preferred_currency: string | null
          preferred_locale: string
          source: string | null
          status: string | null
          tags: string[] | null
          total_bookings_count: number | null
          total_revenue: number | null
          upcoming_booking_date: string | null
          updated_at: string
          user_id: string | null
          whatsapp: string | null
        }
        ComputedFields: never
        Insert: {
          cancelled_bookings_count?: number | null
          completed_bookings_count?: number | null
          country: string
          country_code?: string | null
          created_at?: string
          email: string
          first_booking_date?: string | null
          first_name: string
          hotel?: string | null
          id?: string
          last_contact_at?: string | null
          last_name: string
          latest_booking_date?: string | null
          notes?: string | null
          outstanding_amount?: number | null
          phone: string
          preferred_currency?: string | null
          preferred_locale?: string
          source?: string | null
          status?: string | null
          tags?: string[] | null
          total_bookings_count?: number | null
          total_revenue?: number | null
          upcoming_booking_date?: string | null
          updated_at?: string
          user_id?: string | null
          whatsapp?: string | null
        }
        Update: {
          cancelled_bookings_count?: number | null
          completed_bookings_count?: number | null
          country?: string
          country_code?: string | null
          created_at?: string
          email?: string
          first_booking_date?: string | null
          first_name?: string
          hotel?: string | null
          id?: string
          last_contact_at?: string | null
          last_name?: string
          latest_booking_date?: string | null
          notes?: string | null
          outstanding_amount?: number | null
          phone?: string
          preferred_currency?: string | null
          preferred_locale?: string
          source?: string | null
          status?: string | null
          tags?: string[] | null
          total_bookings_count?: number | null
          total_revenue?: number | null
          upcoming_booking_date?: string | null
          updated_at?: string
          user_id?: string | null
          whatsapp?: string | null
        }
        Relationships: []
      }
      departures: {
        Row: {
          booked_passengers: number
          capacity: number
          captain_id: string | null
          created_at: string
          crew_ids: string[] | null
          date: string
          driver_id: string | null
          driver_name: string | null
          end_time: string
          guide_id: string | null
          id: string
          maintenance_verified_at: string | null
          notes: string | null
          remaining_capacity: number
          resource_management_mode: string
          start_time: string
          status: string
          tour_id: string
          updated_at: string
          vehicle_name: string | null
          vessel_id: string | null
          weather_status: string | null
        }
        ComputedFields: never
        Insert: {
          booked_passengers?: number
          capacity: number
          captain_id?: string | null
          created_at?: string
          crew_ids?: string[] | null
          date: string
          driver_id?: string | null
          driver_name?: string | null
          end_time: string
          guide_id?: string | null
          id?: string
          maintenance_verified_at?: string | null
          notes?: string | null
          remaining_capacity: number
          resource_management_mode?: string
          start_time: string
          status?: string
          tour_id: string
          updated_at?: string
          vehicle_name?: string | null
          vessel_id?: string | null
          weather_status?: string | null
        }
        Update: {
          booked_passengers?: number
          capacity?: number
          captain_id?: string | null
          created_at?: string
          crew_ids?: string[] | null
          date?: string
          driver_id?: string | null
          driver_name?: string | null
          end_time?: string
          guide_id?: string | null
          id?: string
          maintenance_verified_at?: string | null
          notes?: string | null
          remaining_capacity?: number
          resource_management_mode?: string
          start_time?: string
          status?: string
          tour_id?: string
          updated_at?: string
          vehicle_name?: string | null
          vessel_id?: string | null
          weather_status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "departures_captain_id_fkey"
            columns: ["captain_id"]
            isOneToOne: false
            referencedRelation: "guides"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "departures_driver_id_fkey"
            columns: ["driver_id"]
            isOneToOne: false
            referencedRelation: "guides"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "departures_guide_id_fkey"
            columns: ["guide_id"]
            isOneToOne: false
            referencedRelation: "guides"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "departures_tour_id_fkey"
            columns: ["tour_id"]
            isOneToOne: false
            referencedRelation: "tours"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "departures_vessel_id_fkey"
            columns: ["vessel_id"]
            isOneToOne: false
            referencedRelation: "vessels"
            referencedColumns: ["id"]
          },
        ]
      }
      destinations: {
        Row: {
          created_at: string
          description: string | null
          distance_from_airport: string | null
          gallery: string[] | null
          id: string
          main_image: string | null
          name: string
          seo_description: string | null
          seo_keywords: string[] | null
          seo_title: string | null
          slug: string
          sort_order: number
          status: string
          tagline: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          distance_from_airport?: string | null
          gallery?: string[] | null
          id?: string
          main_image?: string | null
          name: string
          seo_description?: string | null
          seo_keywords?: string[] | null
          seo_title?: string | null
          slug: string
          sort_order?: number
          status?: string
          tagline?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          distance_from_airport?: string | null
          gallery?: string[] | null
          id?: string
          main_image?: string | null
          name?: string
          seo_description?: string | null
          seo_keywords?: string[] | null
          seo_title?: string | null
          slug?: string
          sort_order?: number
          status?: string
          tagline?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      email_provider_events: {
        Row: {
          event_id: string
          event_type: string
          id: string
          occurred_at: string
          payload: NonNullable<Json>
          provider_message_id: string
          received_at: string
          recipient_address: string | null
        }
        ComputedFields: never
        Insert: {
          event_id: string
          event_type: string
          id?: string
          occurred_at: string
          payload?: NonNullable<Json>
          provider_message_id: string
          received_at?: string
          recipient_address?: string | null
        }
        Update: {
          event_id?: string
          event_type?: string
          id?: string
          occurred_at?: string
          payload?: NonNullable<Json>
          provider_message_id?: string
          received_at?: string
          recipient_address?: string | null
        }
        Relationships: []
      }
      exclusive_departures: {
        Row: {
          captain_id: string | null
          created_at: string
          date: string
          driver_id: string | null
          end_time: string
          exclusive_trip_id: string
          guide_id: string | null
          id: string
          maximum_guests: number
          notes: string | null
          start_time: string
          status: string
          updated_at: string
          vessel_id: string | null
        }
        ComputedFields: never
        Insert: {
          captain_id?: string | null
          created_at?: string
          date: string
          driver_id?: string | null
          end_time: string
          exclusive_trip_id: string
          guide_id?: string | null
          id?: string
          maximum_guests: number
          notes?: string | null
          start_time: string
          status?: string
          updated_at?: string
          vessel_id?: string | null
        }
        Update: {
          captain_id?: string | null
          created_at?: string
          date?: string
          driver_id?: string | null
          end_time?: string
          exclusive_trip_id?: string
          guide_id?: string | null
          id?: string
          maximum_guests?: number
          notes?: string | null
          start_time?: string
          status?: string
          updated_at?: string
          vessel_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "exclusive_departures_captain_id_fkey"
            columns: ["captain_id"]
            isOneToOne: false
            referencedRelation: "guides"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exclusive_departures_driver_id_fkey"
            columns: ["driver_id"]
            isOneToOne: false
            referencedRelation: "guides"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exclusive_departures_exclusive_trip_id_fkey"
            columns: ["exclusive_trip_id"]
            isOneToOne: false
            referencedRelation: "exclusive_trips"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exclusive_departures_guide_id_fkey"
            columns: ["guide_id"]
            isOneToOne: false
            referencedRelation: "guides"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exclusive_departures_vessel_id_fkey"
            columns: ["vessel_id"]
            isOneToOne: false
            referencedRelation: "vessels"
            referencedColumns: ["id"]
          },
        ]
      }
      exclusive_reservations: {
        Row: {
          booking_id: string | null
          created_at: string
          currency: string
          customer_country: string | null
          customer_email: string
          customer_first_name: string
          customer_hotel: string | null
          customer_last_name: string
          customer_phone: string
          exclusive_departure_id: string
          fixed_trip_price: number
          guest_count: number
          id: string
          idempotency_key: string
          payment_method: string
          payment_status: string
          reservation_reference: string
          special_requests: string | null
          status: string
          total: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          booking_id?: string | null
          created_at?: string
          currency: string
          customer_country?: string | null
          customer_email: string
          customer_first_name: string
          customer_hotel?: string | null
          customer_last_name: string
          customer_phone: string
          exclusive_departure_id: string
          fixed_trip_price: number
          guest_count: number
          id?: string
          idempotency_key: string
          payment_method?: string
          payment_status?: string
          reservation_reference: string
          special_requests?: string | null
          status?: string
          total: number
          updated_at?: string
        }
        Update: {
          booking_id?: string | null
          created_at?: string
          currency?: string
          customer_country?: string | null
          customer_email?: string
          customer_first_name?: string
          customer_hotel?: string | null
          customer_last_name?: string
          customer_phone?: string
          exclusive_departure_id?: string
          fixed_trip_price?: number
          guest_count?: number
          id?: string
          idempotency_key?: string
          payment_method?: string
          payment_status?: string
          reservation_reference?: string
          special_requests?: string | null
          status?: string
          total?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "exclusive_reservations_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: true
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exclusive_reservations_exclusive_departure_id_fkey"
            columns: ["exclusive_departure_id"]
            isOneToOne: false
            referencedRelation: "exclusive_departures"
            referencedColumns: ["id"]
          },
        ]
      }
      exclusive_trips: {
        Row: {
          created_at: string
          currency: string
          fixed_trip_price: number
          id: string
          is_active: boolean
          maximum_guests: number
          minimum_guests: number
          tour_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          currency?: string
          fixed_trip_price: number
          id?: string
          is_active?: boolean
          maximum_guests: number
          minimum_guests?: number
          tour_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          currency?: string
          fixed_trip_price?: number
          id?: string
          is_active?: boolean
          maximum_guests?: number
          minimum_guests?: number
          tour_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "exclusive_trips_tour_id_fkey"
            columns: ["tour_id"]
            isOneToOne: true
            referencedRelation: "tours"
            referencedColumns: ["id"]
          },
        ]
      }
      faqs: {
        Row: {
          answer: string
          category: string
          created_at: string
          id: string
          is_published: boolean
          question: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          answer: string
          category: string
          created_at?: string
          id?: string
          is_published?: boolean
          question: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          answer?: string
          category?: string
          created_at?: string
          id?: string
          is_published?: boolean
          question?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      guides: {
        Row: {
          availability_status: string | null
          created_at: string
          email: string | null
          full_name: string
          id: string
          is_active: boolean
          languages: string[] | null
          license_number: string | null
          notes: string | null
          phone: string | null
          rating: number
          role: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          availability_status?: string | null
          created_at?: string
          email?: string | null
          full_name: string
          id?: string
          is_active?: boolean
          languages?: string[] | null
          license_number?: string | null
          notes?: string | null
          phone?: string | null
          rating?: number
          role: string
          updated_at?: string
        }
        Update: {
          availability_status?: string | null
          created_at?: string
          email?: string | null
          full_name?: string
          id?: string
          is_active?: boolean
          languages?: string[] | null
          license_number?: string | null
          notes?: string | null
          phone?: string | null
          rating?: number
          role?: string
          updated_at?: string
        }
        Relationships: []
      }
      inquiries: {
        Row: {
          admin_notes: string | null
          assigned_staff_id: string | null
          created_at: string
          customer_name: string
          email: string
          id: string
          ip_address: string | null
          message: string
          phone: string | null
          source: string
          status: string
          subject: string
          tour_id: string | null
          tour_title: string | null
          updated_at: string
          website_url_hp: string | null
          whatsapp: string | null
        }
        ComputedFields: never
        Insert: {
          admin_notes?: string | null
          assigned_staff_id?: string | null
          created_at?: string
          customer_name: string
          email: string
          id?: string
          ip_address?: string | null
          message: string
          phone?: string | null
          source?: string
          status?: string
          subject?: string
          tour_id?: string | null
          tour_title?: string | null
          updated_at?: string
          website_url_hp?: string | null
          whatsapp?: string | null
        }
        Update: {
          admin_notes?: string | null
          assigned_staff_id?: string | null
          created_at?: string
          customer_name?: string
          email?: string
          id?: string
          ip_address?: string | null
          message?: string
          phone?: string | null
          source?: string
          status?: string
          subject?: string
          tour_id?: string | null
          tour_title?: string | null
          updated_at?: string
          website_url_hp?: string | null
          whatsapp?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "inquiries_assigned_staff_id_fkey"
            columns: ["assigned_staff_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      invoices: {
        Row: {
          balance: number
          booking_id: string
          company_details: NonNullable<Json>
          created_at: string
          currency: string
          customer_email: string | null
          customer_id: string | null
          customer_name: string | null
          customer_phone: string | null
          discount: number
          due_date: string
          id: string
          invoice_number: string
          issue_date: string
          line_items: NonNullable<Json>
          notes: string | null
          paid: number
          status: string
          subtotal: number
          tax_amount: number
          total: number
          tour_date: string | null
          tour_title: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          balance?: number
          booking_id: string
          company_details?: NonNullable<Json>
          created_at?: string
          currency?: string
          customer_email?: string | null
          customer_id?: string | null
          customer_name?: string | null
          customer_phone?: string | null
          discount?: number
          due_date?: string
          id?: string
          invoice_number: string
          issue_date?: string
          line_items?: NonNullable<Json>
          notes?: string | null
          paid?: number
          status?: string
          subtotal?: number
          tax_amount?: number
          total?: number
          tour_date?: string | null
          tour_title?: string | null
          updated_at?: string
        }
        Update: {
          balance?: number
          booking_id?: string
          company_details?: NonNullable<Json>
          created_at?: string
          currency?: string
          customer_email?: string | null
          customer_id?: string | null
          customer_name?: string | null
          customer_phone?: string | null
          discount?: number
          due_date?: string
          id?: string
          invoice_number?: string
          issue_date?: string
          line_items?: NonNullable<Json>
          notes?: string | null
          paid?: number
          status?: string
          subtotal?: number
          tax_amount?: number
          total?: number
          tour_date?: string | null
          tour_title?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "invoices_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      leads: {
        Row: {
          assigned_staff_id: string | null
          assigned_staff_name: string | null
          contact_attempts_count: number
          country: string | null
          created_at: string
          currency: string
          customer_id: string | null
          destination: string | null
          email: string | null
          estimated_value: number
          follow_up_date: string | null
          hotel: string | null
          id: string
          interested_tour_id: string | null
          interested_tour_title: string | null
          last_contact_at: string | null
          lost_reason: string | null
          name: string
          notes: string | null
          number_of_guests: number
          phone: string | null
          score: number
          source: string
          stage: string
          status: string
          tags: string[] | null
          travel_date: string | null
          updated_at: string
          whatsapp: string | null
        }
        ComputedFields: never
        Insert: {
          assigned_staff_id?: string | null
          assigned_staff_name?: string | null
          contact_attempts_count?: number
          country?: string | null
          created_at?: string
          currency?: string
          customer_id?: string | null
          destination?: string | null
          email?: string | null
          estimated_value?: number
          follow_up_date?: string | null
          hotel?: string | null
          id?: string
          interested_tour_id?: string | null
          interested_tour_title?: string | null
          last_contact_at?: string | null
          lost_reason?: string | null
          name: string
          notes?: string | null
          number_of_guests?: number
          phone?: string | null
          score?: number
          source?: string
          stage?: string
          status?: string
          tags?: string[] | null
          travel_date?: string | null
          updated_at?: string
          whatsapp?: string | null
        }
        Update: {
          assigned_staff_id?: string | null
          assigned_staff_name?: string | null
          contact_attempts_count?: number
          country?: string | null
          created_at?: string
          currency?: string
          customer_id?: string | null
          destination?: string | null
          email?: string | null
          estimated_value?: number
          follow_up_date?: string | null
          hotel?: string | null
          id?: string
          interested_tour_id?: string | null
          interested_tour_title?: string | null
          last_contact_at?: string | null
          lost_reason?: string | null
          name?: string
          notes?: string | null
          number_of_guests?: number
          phone?: string | null
          score?: number
          source?: string
          stage?: string
          status?: string
          tags?: string[] | null
          travel_date?: string | null
          updated_at?: string
          whatsapp?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "leads_assigned_staff_id_fkey"
            columns: ["assigned_staff_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leads_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leads_interested_tour_id_fkey"
            columns: ["interested_tour_id"]
            isOneToOne: false
            referencedRelation: "tours"
            referencedColumns: ["id"]
          },
        ]
      }
      media_assets: {
        Row: {
          alt_text: string | null
          bucket_name: string
          created_at: string
          file_name: string
          file_size_bytes: number
          id: string
          mime_type: string
          public_url: string
          storage_path: string
          title: string | null
          tour_id: string | null
          updated_at: string
          uploaded_by: string | null
        }
        ComputedFields: never
        Insert: {
          alt_text?: string | null
          bucket_name?: string
          created_at?: string
          file_name: string
          file_size_bytes?: number
          id?: string
          mime_type: string
          public_url: string
          storage_path: string
          title?: string | null
          tour_id?: string | null
          updated_at?: string
          uploaded_by?: string | null
        }
        Update: {
          alt_text?: string | null
          bucket_name?: string
          created_at?: string
          file_name?: string
          file_size_bytes?: number
          id?: string
          mime_type?: string
          public_url?: string
          storage_path?: string
          title?: string | null
          tour_id?: string | null
          updated_at?: string
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "media_assets_tour_id_fkey"
            columns: ["tour_id"]
            isOneToOne: false
            referencedRelation: "tours"
            referencedColumns: ["id"]
          },
        ]
      }
      newsletter_subscriptions: {
        Row: {
          created_at: string
          discount_code: string
          email: string
          id: string
          metadata: Json | null
          source: string
          status: string
          updated_at: string
          website_url_hp: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          discount_code?: string
          email: string
          id?: string
          metadata?: Json | null
          source?: string
          status?: string
          updated_at?: string
          website_url_hp?: string | null
        }
        Update: {
          created_at?: string
          discount_code?: string
          email?: string
          id?: string
          metadata?: Json | null
          source?: string
          status?: string
          updated_at?: string
          website_url_hp?: string | null
        }
        Relationships: []
      }
      operational_assignments: {
        Row: {
          created_at: string
          date: string
          departure_time: string
          guide_id: string | null
          id: string
          notes: string | null
          status: string
          tour_id: string
          updated_at: string
          vessel_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          date: string
          departure_time: string
          guide_id?: string | null
          id?: string
          notes?: string | null
          status?: string
          tour_id: string
          updated_at?: string
          vessel_id?: string | null
        }
        Update: {
          created_at?: string
          date?: string
          departure_time?: string
          guide_id?: string | null
          id?: string
          notes?: string | null
          status?: string
          tour_id?: string
          updated_at?: string
          vessel_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "operational_assignments_guide_id_fkey"
            columns: ["guide_id"]
            isOneToOne: false
            referencedRelation: "guides"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "operational_assignments_tour_id_fkey"
            columns: ["tour_id"]
            isOneToOne: false
            referencedRelation: "tours"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "operational_assignments_vessel_id_fkey"
            columns: ["vessel_id"]
            isOneToOne: false
            referencedRelation: "vessels"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_providers: {
        Row: {
          config: Json | null
          created_at: string
          description: string | null
          id: string
          is_connected: boolean
          is_manual: boolean
          name: string
          provider_type: string
          supported_currencies: string[]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          config?: Json | null
          created_at?: string
          description?: string | null
          id: string
          is_connected?: boolean
          is_manual?: boolean
          name: string
          provider_type: string
          supported_currencies?: string[]
          updated_at?: string
        }
        Update: {
          config?: Json | null
          created_at?: string
          description?: string | null
          id?: string
          is_connected?: boolean
          is_manual?: boolean
          name?: string
          provider_type?: string
          supported_currencies?: string[]
          updated_at?: string
        }
        Relationships: []
      }
      payment_transactions: {
        Row: {
          amount: number
          booking_id: string
          booking_reference: string | null
          created_at: string
          currency: string
          customer_email: string | null
          customer_id: string | null
          customer_name: string | null
          customer_phone: string | null
          id: string
          idempotency_key: string | null
          is_manual: boolean
          notes: string | null
          payment_date: string
          payment_method: string
          provider: string | null
          recorded_by: string | null
          status: string
          transaction_reference: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          booking_id: string
          booking_reference?: string | null
          created_at?: string
          currency?: string
          customer_email?: string | null
          customer_id?: string | null
          customer_name?: string | null
          customer_phone?: string | null
          id?: string
          idempotency_key?: string | null
          is_manual?: boolean
          notes?: string | null
          payment_date?: string
          payment_method: string
          provider?: string | null
          recorded_by?: string | null
          status?: string
          transaction_reference?: string | null
          updated_at?: string
        }
        Update: {
          amount?: number
          booking_id?: string
          booking_reference?: string | null
          created_at?: string
          currency?: string
          customer_email?: string | null
          customer_id?: string | null
          customer_name?: string | null
          customer_phone?: string | null
          id?: string
          idempotency_key?: string | null
          is_manual?: boolean
          notes?: string | null
          payment_date?: string
          payment_method?: string
          provider?: string | null
          recorded_by?: string | null
          status?: string
          transaction_reference?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_transactions_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_transactions_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      pickup_locations: {
        Row: {
          area: string
          code: string
          created_at: string
          description: string | null
          fee_eur_flat: number | null
          fee_eur_per_person: number
          id: string
          is_active: boolean
          name: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          area: string
          code: string
          created_at?: string
          description?: string | null
          fee_eur_flat?: number | null
          fee_eur_per_person?: number
          id?: string
          is_active?: boolean
          name: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          area?: string
          code?: string
          created_at?: string
          description?: string | null
          fee_eur_flat?: number | null
          fee_eur_per_person?: number
          id?: string
          is_active?: boolean
          name?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      pickup_schedules: {
        Row: {
          booking_id: string | null
          booking_reference: string
          created_at: string
          customer_name: string
          customer_phone: string | null
          departure_id: string | null
          departure_time: string | null
          driver_id: string | null
          driver_name: string | null
          hotel: string
          id: string
          location: string
          notes: string | null
          passenger_count: number
          pickup_time: string
          special_requests: string | null
          status: string
          tour_date: string
          tour_title: string | null
          updated_at: string
          vehicle: string | null
        }
        ComputedFields: never
        Insert: {
          booking_id?: string | null
          booking_reference: string
          created_at?: string
          customer_name: string
          customer_phone?: string | null
          departure_id?: string | null
          departure_time?: string | null
          driver_id?: string | null
          driver_name?: string | null
          hotel: string
          id?: string
          location?: string
          notes?: string | null
          passenger_count?: number
          pickup_time?: string
          special_requests?: string | null
          status?: string
          tour_date?: string
          tour_title?: string | null
          updated_at?: string
          vehicle?: string | null
        }
        Update: {
          booking_id?: string | null
          booking_reference?: string
          created_at?: string
          customer_name?: string
          customer_phone?: string | null
          departure_id?: string | null
          departure_time?: string | null
          driver_id?: string | null
          driver_name?: string | null
          hotel?: string
          id?: string
          location?: string
          notes?: string | null
          passenger_count?: number
          pickup_time?: string
          special_requests?: string | null
          status?: string
          tour_date?: string
          tour_title?: string | null
          updated_at?: string
          vehicle?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pickup_schedules_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pickup_schedules_departure_id_fkey"
            columns: ["departure_id"]
            isOneToOne: false
            referencedRelation: "departures"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pickup_schedules_driver_id_fkey"
            columns: ["driver_id"]
            isOneToOne: false
            referencedRelation: "guides"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          confirmation_sent_at: string | null
          country: string | null
          country_code: string | null
          created_at: string
          email: string
          full_name: string | null
          id: string
          is_confirmed: boolean
          phone: string | null
          role: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          confirmation_sent_at?: string | null
          country?: string | null
          country_code?: string | null
          created_at?: string
          email: string
          full_name?: string | null
          id: string
          is_confirmed?: boolean
          phone?: string | null
          role?: string
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          confirmation_sent_at?: string | null
          country?: string | null
          country_code?: string | null
          created_at?: string
          email?: string
          full_name?: string | null
          id?: string
          is_confirmed?: boolean
          phone?: string | null
          role?: string
          updated_at?: string
        }
        Relationships: []
      }
      rate_limit_buckets: {
        Row: {
          bucket_key: string
          bucket_window: string
          created_at: string
          hit_count: number
        }
        ComputedFields: never
        Insert: {
          bucket_key: string
          bucket_window: string
          created_at?: string
          hit_count?: number
        }
        Update: {
          bucket_key?: string
          bucket_window?: string
          created_at?: string
          hit_count?: number
        }
        Relationships: []
      }
      refund_records: {
        Row: {
          amount: number
          approved_amount: number | null
          approved_by: string | null
          booking_id: string
          booking_reference: string | null
          created_at: string
          currency: string
          customer_email: string | null
          customer_id: string | null
          customer_name: string | null
          id: string
          idempotency_key: string | null
          notes: string | null
          payment_id: string | null
          processed_by: string | null
          processed_date: string | null
          reason: string
          refund_method: string
          requested_amount: number | null
          requested_by: string | null
          status: string
          transaction_reference: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          approved_amount?: number | null
          approved_by?: string | null
          booking_id: string
          booking_reference?: string | null
          created_at?: string
          currency?: string
          customer_email?: string | null
          customer_id?: string | null
          customer_name?: string | null
          id?: string
          idempotency_key?: string | null
          notes?: string | null
          payment_id?: string | null
          processed_by?: string | null
          processed_date?: string | null
          reason: string
          refund_method?: string
          requested_amount?: number | null
          requested_by?: string | null
          status?: string
          transaction_reference?: string | null
          updated_at?: string
        }
        Update: {
          amount?: number
          approved_amount?: number | null
          approved_by?: string | null
          booking_id?: string
          booking_reference?: string | null
          created_at?: string
          currency?: string
          customer_email?: string | null
          customer_id?: string | null
          customer_name?: string | null
          id?: string
          idempotency_key?: string | null
          notes?: string | null
          payment_id?: string | null
          processed_by?: string | null
          processed_date?: string | null
          reason?: string
          refund_method?: string
          requested_amount?: number | null
          requested_by?: string | null
          status?: string
          transaction_reference?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "refund_records_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "refund_records_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "refund_records_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payment_transactions"
            referencedColumns: ["id"]
          },
        ]
      }
      reviews: {
        Row: {
          author_name: string
          comment: string
          country: string | null
          country_code: string | null
          created_at: string
          date: string
          id: string
          is_published: boolean
          rating: number
          tour_id: string | null
          traveler_type: string | null
          verified_booking: boolean
        }
        ComputedFields: never
        Insert: {
          author_name: string
          comment: string
          country?: string | null
          country_code?: string | null
          created_at?: string
          date?: string
          id?: string
          is_published?: boolean
          rating: number
          tour_id?: string | null
          traveler_type?: string | null
          verified_booking?: boolean
        }
        Update: {
          author_name?: string
          comment?: string
          country?: string | null
          country_code?: string | null
          created_at?: string
          date?: string
          id?: string
          is_published?: boolean
          rating?: number
          tour_id?: string | null
          traveler_type?: string | null
          verified_booking?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "reviews_tour_id_fkey"
            columns: ["tour_id"]
            isOneToOne: false
            referencedRelation: "tours"
            referencedColumns: ["id"]
          },
        ]
      }
      role_permissions: {
        Row: {
          created_at: string
          permission_id: string
          role_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          permission_id: string
          role_id: string
        }
        Update: {
          created_at?: string
          permission_id?: string
          role_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "role_permissions_permission_id_fkey"
            columns: ["permission_id"]
            isOneToOne: false
            referencedRelation: "access_permissions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "role_permissions_role_id_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "access_roles"
            referencedColumns: ["id"]
          },
        ]
      }
      seo_metadata: {
        Row: {
          canonical_url: string | null
          created_at: string
          entity_id: string | null
          entity_type: string
          id: string
          meta_description: string | null
          og_description: string | null
          og_image: string | null
          og_title: string | null
          page_slug: string | null
          robots_follow: boolean
          robots_index: boolean
          seo_keywords: string[] | null
          seo_title: string | null
          social_image: string | null
          structured_data: Json | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          canonical_url?: string | null
          created_at?: string
          entity_id?: string | null
          entity_type: string
          id?: string
          meta_description?: string | null
          og_description?: string | null
          og_image?: string | null
          og_title?: string | null
          page_slug?: string | null
          robots_follow?: boolean
          robots_index?: boolean
          seo_keywords?: string[] | null
          seo_title?: string | null
          social_image?: string | null
          structured_data?: Json | null
          updated_at?: string
        }
        Update: {
          canonical_url?: string | null
          created_at?: string
          entity_id?: string | null
          entity_type?: string
          id?: string
          meta_description?: string | null
          og_description?: string | null
          og_image?: string | null
          og_title?: string | null
          page_slug?: string | null
          robots_follow?: boolean
          robots_index?: boolean
          seo_keywords?: string[] | null
          seo_title?: string | null
          social_image?: string | null
          structured_data?: Json | null
          updated_at?: string
        }
        Relationships: []
      }
      site_settings: {
        Row: {
          description: string | null
          key: string
          updated_at: string
          updated_by: string | null
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          description?: string | null
          key: string
          updated_at?: string
          updated_by?: string | null
          value: NonNullable<Json>
        }
        Update: {
          description?: string | null
          key?: string
          updated_at?: string
          updated_by?: string | null
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      staff_notifications: {
        Row: {
          archived_at: string | null
          category: string
          created_at: string
          dedup_key: string | null
          entity_id: string | null
          entity_type: string | null
          id: string
          is_read: boolean
          link_tab: string | null
          message: string
          read_at: string | null
          severity: string
          title: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          category: string
          created_at?: string
          dedup_key?: string | null
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          is_read?: boolean
          link_tab?: string | null
          message: string
          read_at?: string | null
          severity?: string
          title: string
        }
        Update: {
          archived_at?: string | null
          category?: string
          created_at?: string
          dedup_key?: string | null
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          is_read?: boolean
          link_tab?: string | null
          message?: string
          read_at?: string | null
          severity?: string
          title?: string
        }
        Relationships: []
      }
      support_ticket_events: {
        Row: {
          actor_id: string | null
          created_at: string
          details: NonNullable<Json>
          event_type: string
          id: number
          ticket_id: string
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          event_type: string
          id?: never
          ticket_id: string
        }
        Update: {
          actor_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          event_type?: string
          id?: never
          ticket_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_ticket_events_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "support_tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      support_ticket_messages: {
        Row: {
          attachments: NonNullable<Json>
          author_id: string
          body: string
          created_at: string
          id: string
          is_internal: boolean
          ticket_id: string
        }
        ComputedFields: never
        Insert: {
          attachments?: NonNullable<Json>
          author_id: string
          body: string
          created_at?: string
          id?: string
          is_internal?: boolean
          ticket_id: string
        }
        Update: {
          attachments?: NonNullable<Json>
          author_id?: string
          body?: string
          created_at?: string
          id?: string
          is_internal?: boolean
          ticket_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_ticket_messages_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "support_tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      support_tickets: {
        Row: {
          assigned_to: string | null
          booking_id: string | null
          category: string
          closed_at: string | null
          created_at: string
          customer_id: string | null
          department: string
          description: string
          first_response_at: string | null
          first_response_due_at: string
          id: string
          last_message_at: string
          priority: string
          requester_id: string
          resolution_due_at: string
          resolved_at: string | null
          status: string
          subject: string
          ticket_number: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assigned_to?: string | null
          booking_id?: string | null
          category?: string
          closed_at?: string | null
          created_at?: string
          customer_id?: string | null
          department?: string
          description: string
          first_response_at?: string | null
          first_response_due_at?: string
          id?: string
          last_message_at?: string
          priority?: string
          requester_id: string
          resolution_due_at?: string
          resolved_at?: string | null
          status?: string
          subject: string
          ticket_number?: never
          updated_at?: string
        }
        Update: {
          assigned_to?: string | null
          booking_id?: string | null
          category?: string
          closed_at?: string | null
          created_at?: string
          customer_id?: string | null
          department?: string
          description?: string
          first_response_at?: string | null
          first_response_due_at?: string
          id?: string
          last_message_at?: string
          priority?: string
          requester_id?: string
          resolution_due_at?: string
          resolved_at?: string | null
          status?: string
          subject?: string
          ticket_number?: never
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_tickets_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "support_tickets_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      technical_events: {
        Row: {
          actor_user_id: string | null
          created_at: string
          duration_ms: number | null
          event_type: string
          id: string
          message: string
          metadata: NonNullable<Json>
          request_method: string | null
          request_path: string | null
          severity: string
          source: string
          status_code: number | null
        }
        ComputedFields: never
        Insert: {
          actor_user_id?: string | null
          created_at?: string
          duration_ms?: number | null
          event_type: string
          id?: string
          message: string
          metadata?: NonNullable<Json>
          request_method?: string | null
          request_path?: string | null
          severity: string
          source: string
          status_code?: number | null
        }
        Update: {
          actor_user_id?: string | null
          created_at?: string
          duration_ms?: number | null
          event_type?: string
          id?: string
          message?: string
          metadata?: NonNullable<Json>
          request_method?: string | null
          request_path?: string | null
          severity?: string
          source?: string
          status_code?: number | null
        }
        Relationships: []
      }
      tour_assigned_extras: {
        Row: {
          created_at: string
          custom_price_eur: number | null
          extra_id: string
          is_active: boolean | null
          sort_order: number | null
          tour_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          custom_price_eur?: number | null
          extra_id: string
          is_active?: boolean | null
          sort_order?: number | null
          tour_id: string
        }
        Update: {
          created_at?: string
          custom_price_eur?: number | null
          extra_id?: string
          is_active?: boolean | null
          sort_order?: number | null
          tour_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tour_assigned_extras_extra_id_fkey"
            columns: ["extra_id"]
            isOneToOne: false
            referencedRelation: "tour_extras"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tour_assigned_extras_tour_id_fkey"
            columns: ["tour_id"]
            isOneToOne: false
            referencedRelation: "tours"
            referencedColumns: ["id"]
          },
        ]
      }
      tour_availability: {
        Row: {
          booked_count: number
          created_at: string
          date: string
          departure_id: string | null
          id: string
          is_blackout: boolean
          max_capacity: number
          notes: string | null
          status: string
          tour_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          booked_count?: number
          created_at?: string
          date: string
          departure_id?: string | null
          id?: string
          is_blackout?: boolean
          max_capacity?: number
          notes?: string | null
          status?: string
          tour_id: string
          updated_at?: string
        }
        Update: {
          booked_count?: number
          created_at?: string
          date?: string
          departure_id?: string | null
          id?: string
          is_blackout?: boolean
          max_capacity?: number
          notes?: string | null
          status?: string
          tour_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tour_availability_departure_id_fkey"
            columns: ["departure_id"]
            isOneToOne: false
            referencedRelation: "departures"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tour_availability_tour_id_fkey"
            columns: ["tour_id"]
            isOneToOne: false
            referencedRelation: "tours"
            referencedColumns: ["id"]
          },
        ]
      }
      tour_categories: {
        Row: {
          category_id: string
          sort_order: number
          tour_id: string
        }
        ComputedFields: never
        Insert: {
          category_id: string
          sort_order?: number
          tour_id: string
        }
        Update: {
          category_id?: string
          sort_order?: number
          tour_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tour_categories_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tour_categories_tour_id_fkey"
            columns: ["tour_id"]
            isOneToOne: false
            referencedRelation: "tours"
            referencedColumns: ["id"]
          },
        ]
      }
      tour_exclusions: {
        Row: {
          created_at: string
          id: string
          item: string
          sort_order: number
          tour_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          item: string
          sort_order?: number
          tour_id: string
        }
        Update: {
          created_at?: string
          id?: string
          item?: string
          sort_order?: number
          tour_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tour_exclusions_tour_id_fkey"
            columns: ["tour_id"]
            isOneToOne: false
            referencedRelation: "tours"
            referencedColumns: ["id"]
          },
        ]
      }
      tour_extras: {
        Row: {
          created_at: string
          currency: string
          description: string | null
          id: string
          image_url: string | null
          is_active: boolean
          max_quantity: number
          min_quantity: number
          name: string
          price_eur: number
          pricing_type: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          currency?: string
          description?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          max_quantity?: number
          min_quantity?: number
          name: string
          price_eur?: number
          pricing_type?: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          currency?: string
          description?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          max_quantity?: number
          min_quantity?: number
          name?: string
          price_eur?: number
          pricing_type?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      tour_faqs: {
        Row: {
          answer: string
          created_at: string
          id: string
          question: string
          section: string
          sort_order: number
          tour_id: string
        }
        ComputedFields: never
        Insert: {
          answer: string
          created_at?: string
          id?: string
          question: string
          section?: string
          sort_order?: number
          tour_id: string
        }
        Update: {
          answer?: string
          created_at?: string
          id?: string
          question?: string
          section?: string
          sort_order?: number
          tour_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tour_faqs_tour_id_fkey"
            columns: ["tour_id"]
            isOneToOne: false
            referencedRelation: "tours"
            referencedColumns: ["id"]
          },
        ]
      }
      tour_highlights: {
        Row: {
          created_at: string
          id: string
          item: string
          sort_order: number
          tour_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          item: string
          sort_order?: number
          tour_id: string
        }
        Update: {
          created_at?: string
          id?: string
          item?: string
          sort_order?: number
          tour_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tour_highlights_tour_id_fkey"
            columns: ["tour_id"]
            isOneToOne: false
            referencedRelation: "tours"
            referencedColumns: ["id"]
          },
        ]
      }
      tour_images: {
        Row: {
          alt_text: string | null
          caption: string | null
          created_at: string
          id: string
          image_url: string
          is_primary: boolean
          sort_order: number
          storage_path: string | null
          tour_id: string
        }
        ComputedFields: never
        Insert: {
          alt_text?: string | null
          caption?: string | null
          created_at?: string
          id?: string
          image_url: string
          is_primary?: boolean
          sort_order?: number
          storage_path?: string | null
          tour_id: string
        }
        Update: {
          alt_text?: string | null
          caption?: string | null
          created_at?: string
          id?: string
          image_url?: string
          is_primary?: boolean
          sort_order?: number
          storage_path?: string | null
          tour_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tour_images_tour_id_fkey"
            columns: ["tour_id"]
            isOneToOne: false
            referencedRelation: "tours"
            referencedColumns: ["id"]
          },
        ]
      }
      tour_inclusions: {
        Row: {
          created_at: string
          id: string
          item: string
          sort_order: number
          tour_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          item: string
          sort_order?: number
          tour_id: string
        }
        Update: {
          created_at?: string
          id?: string
          item?: string
          sort_order?: number
          tour_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tour_inclusions_tour_id_fkey"
            columns: ["tour_id"]
            isOneToOne: false
            referencedRelation: "tours"
            referencedColumns: ["id"]
          },
        ]
      }
      tour_itinerary: {
        Row: {
          created_at: string
          description: string | null
          id: string
          sort_order: number
          time: string
          title: string
          tour_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          sort_order?: number
          time: string
          title: string
          tour_id: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          sort_order?: number
          time?: string
          title?: string
          tour_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tour_itinerary_tour_id_fkey"
            columns: ["tour_id"]
            isOneToOne: false
            referencedRelation: "tours"
            referencedColumns: ["id"]
          },
        ]
      }
      tour_pickup_locations: {
        Row: {
          pickup_location_id: string
          tour_id: string
        }
        ComputedFields: never
        Insert: {
          pickup_location_id: string
          tour_id: string
        }
        Update: {
          pickup_location_id?: string
          tour_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tour_pickup_locations_pickup_location_id_fkey"
            columns: ["pickup_location_id"]
            isOneToOne: false
            referencedRelation: "pickup_locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tour_pickup_locations_tour_id_fkey"
            columns: ["tour_id"]
            isOneToOne: false
            referencedRelation: "tours"
            referencedColumns: ["id"]
          },
        ]
      }
      tour_vessels: {
        Row: {
          created_at: string
          id: string
          is_default: boolean
          tour_id: string
          vessel_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_default?: boolean
          tour_id: string
          vessel_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_default?: boolean
          tour_id?: string
          vessel_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tour_vessels_tour_id_fkey"
            columns: ["tour_id"]
            isOneToOne: false
            referencedRelation: "tours"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tour_vessels_vessel_id_fkey"
            columns: ["vessel_id"]
            isOneToOne: false
            referencedRelation: "vessels"
            referencedColumns: ["id"]
          },
        ]
      }
      tour_videos: {
        Row: {
          created_at: string
          description: string | null
          id: string
          is_primary: boolean
          provider: string | null
          sort_order: number
          storage_path: string | null
          title: string | null
          tour_id: string
          video_url: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          is_primary?: boolean
          provider?: string | null
          sort_order?: number
          storage_path?: string | null
          title?: string | null
          tour_id: string
          video_url: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          is_primary?: boolean
          provider?: string | null
          sort_order?: number
          storage_path?: string | null
          title?: string | null
          tour_id?: string
          video_url?: string
        }
        Relationships: [
          {
            foreignKeyName: "tour_videos_tour_id_fkey"
            columns: ["tour_id"]
            isOneToOne: false
            referencedRelation: "tours"
            referencedColumns: ["id"]
          },
        ]
      }
      tours: {
        Row: {
          age_restrictions: string | null
          available_days: string[] | null
          badge: string | null
          cancellation_policy: string | null
          child_price: number | null
          created_at: string
          currency: string
          departure_time: string | null
          description: string | null
          destination_id: string | null
          difficulty: string | null
          duration: string
          duration_hours: number
          duration_type: string
          featured: boolean
          id: string
          infant_price: number | null
          is_exclusive: boolean
          languages: string[] | null
          max_guests: number
          minimum_booking_notice_hours: number
          pickup_available: boolean
          pickup_info: string | null
          price: number
          private_price: number | null
          rating: number
          review_count: number
          short_description: string | null
          slug: string
          sort_order: number
          status: string
          title: string
          tour_type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          age_restrictions?: string | null
          available_days?: string[] | null
          badge?: string | null
          cancellation_policy?: string | null
          child_price?: number | null
          created_at?: string
          currency?: string
          departure_time?: string | null
          description?: string | null
          destination_id?: string | null
          difficulty?: string | null
          duration?: string
          duration_hours?: number
          duration_type?: string
          featured?: boolean
          id?: string
          infant_price?: number | null
          is_exclusive?: boolean
          languages?: string[] | null
          max_guests: number
          minimum_booking_notice_hours?: number
          pickup_available?: boolean
          pickup_info?: string | null
          price?: number
          private_price?: number | null
          rating?: number
          review_count?: number
          short_description?: string | null
          slug: string
          sort_order?: number
          status?: string
          title: string
          tour_type?: string
          updated_at?: string
        }
        Update: {
          age_restrictions?: string | null
          available_days?: string[] | null
          badge?: string | null
          cancellation_policy?: string | null
          child_price?: number | null
          created_at?: string
          currency?: string
          departure_time?: string | null
          description?: string | null
          destination_id?: string | null
          difficulty?: string | null
          duration?: string
          duration_hours?: number
          duration_type?: string
          featured?: boolean
          id?: string
          infant_price?: number | null
          is_exclusive?: boolean
          languages?: string[] | null
          max_guests?: number
          minimum_booking_notice_hours?: number
          pickup_available?: boolean
          pickup_info?: string | null
          price?: number
          private_price?: number | null
          rating?: number
          review_count?: number
          short_description?: string | null
          slug?: string
          sort_order?: number
          status?: string
          title?: string
          tour_type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tours_destination_id_fkey"
            columns: ["destination_id"]
            isOneToOne: false
            referencedRelation: "destinations"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          assigned_at: string
          assigned_by: string | null
          role_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          assigned_at?: string
          assigned_by?: string | null
          role_id: string
          user_id: string
        }
        Update: {
          assigned_at?: string
          assigned_by?: string | null
          role_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_roles_role_id_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "access_roles"
            referencedColumns: ["id"]
          },
        ]
      }
      vessels: {
        Row: {
          amenities: string[] | null
          created_at: string
          crew: string | null
          crew_capacity: number | null
          id: string
          is_active: boolean
          maintenance_notes: string | null
          name: string
          next_maintenance: string | null
          next_maintenance_date: string | null
          passenger_capacity: number
          port_marina: string
          registration_number: string | null
          safety_inspection_expiry: string | null
          status: string | null
          updated_at: string
          vessel_type: string
          year_built: number | null
        }
        ComputedFields: never
        Insert: {
          amenities?: string[] | null
          created_at?: string
          crew?: string | null
          crew_capacity?: number | null
          id?: string
          is_active?: boolean
          maintenance_notes?: string | null
          name: string
          next_maintenance?: string | null
          next_maintenance_date?: string | null
          passenger_capacity?: number
          port_marina?: string
          registration_number?: string | null
          safety_inspection_expiry?: string | null
          status?: string | null
          updated_at?: string
          vessel_type: string
          year_built?: number | null
        }
        Update: {
          amenities?: string[] | null
          created_at?: string
          crew?: string | null
          crew_capacity?: number | null
          id?: string
          is_active?: boolean
          maintenance_notes?: string | null
          name?: string
          next_maintenance?: string | null
          next_maintenance_date?: string | null
          passenger_capacity?: number
          port_marina?: string
          registration_number?: string | null
          safety_inspection_expiry?: string | null
          status?: string | null
          updated_at?: string
          vessel_type?: string
          year_built?: number | null
        }
        Relationships: []
      }
      visitor_analytics_settings: {
        Row: {
          audit_log_retention_days: number
          consent_retention_days: number
          event_retention_days: number
          session_retention_days: number
          singleton: boolean
          technical_event_retention_days: number
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          audit_log_retention_days?: number
          consent_retention_days?: number
          event_retention_days?: number
          session_retention_days?: number
          singleton?: boolean
          technical_event_retention_days?: number
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          audit_log_retention_days?: number
          consent_retention_days?: number
          event_retention_days?: number
          session_retention_days?: number
          singleton?: boolean
          technical_event_retention_days?: number
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      visitor_consent_records: {
        Row: {
          analytics: boolean
          consent_source: string
          consent_version: string
          id: string
          marketing: boolean
          necessary: boolean
          recorded_at: string
          user_id: string | null
          visitor_id: string | null
          visitor_session_id: string | null
        }
        ComputedFields: never
        Insert: {
          analytics?: boolean
          consent_source?: string
          consent_version?: string
          id?: string
          marketing?: boolean
          necessary?: boolean
          recorded_at?: string
          user_id?: string | null
          visitor_id?: string | null
          visitor_session_id?: string | null
        }
        Update: {
          analytics?: boolean
          consent_source?: string
          consent_version?: string
          id?: string
          marketing?: boolean
          necessary?: boolean
          recorded_at?: string
          user_id?: string | null
          visitor_id?: string | null
          visitor_session_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "visitor_consent_records_visitor_session_id_fkey"
            columns: ["visitor_session_id"]
            isOneToOne: false
            referencedRelation: "visitor_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      visitor_events: {
        Row: {
          duration_ms: number | null
          event_data: NonNullable<Json>
          event_name: string
          id: string
          occurred_at: string
          page_path: string | null
          page_title: string | null
          session_id: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          duration_ms?: number | null
          event_data?: NonNullable<Json>
          event_name: string
          id?: string
          occurred_at?: string
          page_path?: string | null
          page_title?: string | null
          session_id: string
          user_id?: string | null
        }
        Update: {
          duration_ms?: number | null
          event_data?: NonNullable<Json>
          event_name?: string
          id?: string
          occurred_at?: string
          page_path?: string | null
          page_title?: string | null
          session_id?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "visitor_events_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "visitor_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      visitor_sessions: {
        Row: {
          analytics_consent: boolean
          browser_family: string | null
          city: string | null
          consent_updated_at: string | null
          country_code: string | null
          country_name: string | null
          device_type: string | null
          ended_at: string | null
          id: string
          is_mobile: boolean | null
          landing_path: string
          language: string | null
          language_preferences: string[]
          last_seen_at: string
          locale: string | null
          location_source: string | null
          marketing_consent: boolean
          os_family: string | null
          platform_family: string | null
          referrer_host: string | null
          region_code: string | null
          region_name: string | null
          screen_bucket: string | null
          started_at: string
          timezone: string | null
          user_id: string | null
          utm_campaign: string | null
          utm_content: string | null
          utm_medium: string | null
          utm_source: string | null
          utm_term: string | null
          viewport_bucket: string | null
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          analytics_consent?: boolean
          browser_family?: string | null
          city?: string | null
          consent_updated_at?: string | null
          country_code?: string | null
          country_name?: string | null
          device_type?: string | null
          ended_at?: string | null
          id: string
          is_mobile?: boolean | null
          landing_path?: string
          language?: string | null
          language_preferences?: string[]
          last_seen_at?: string
          locale?: string | null
          location_source?: string | null
          marketing_consent?: boolean
          os_family?: string | null
          platform_family?: string | null
          referrer_host?: string | null
          region_code?: string | null
          region_name?: string | null
          screen_bucket?: string | null
          started_at?: string
          timezone?: string | null
          user_id?: string | null
          utm_campaign?: string | null
          utm_content?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          utm_term?: string | null
          viewport_bucket?: string | null
          visitor_id: string
        }
        Update: {
          analytics_consent?: boolean
          browser_family?: string | null
          city?: string | null
          consent_updated_at?: string | null
          country_code?: string | null
          country_name?: string | null
          device_type?: string | null
          ended_at?: string | null
          id?: string
          is_mobile?: boolean | null
          landing_path?: string
          language?: string | null
          language_preferences?: string[]
          last_seen_at?: string
          locale?: string | null
          location_source?: string | null
          marketing_consent?: boolean
          os_family?: string | null
          platform_family?: string | null
          referrer_host?: string | null
          region_code?: string | null
          region_name?: string | null
          screen_bucket?: string | null
          started_at?: string
          timezone?: string | null
          user_id?: string | null
          utm_campaign?: string | null
          utm_content?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          utm_term?: string | null
          viewport_bucket?: string | null
          visitor_id?: string
        }
        Relationships: []
      }
      weather_bulletins: {
        Row: {
          advisory_notes: string | null
          air_temperature_c: number
          bulletin_date: string
          coast_guard_cleared: boolean
          created_at: string
          harbor_location: string
          id: string
          is_available: boolean | null
          provider: string | null
          raw_data: Json | null
          swell_height_m: number
          visibility_meters: number
          water_temperature_c: number
          wind_direction: string
          wind_speed_knots: number
        }
        ComputedFields: never
        Insert: {
          advisory_notes?: string | null
          air_temperature_c: number
          bulletin_date?: string
          coast_guard_cleared: boolean
          created_at?: string
          harbor_location?: string
          id?: string
          is_available?: boolean | null
          provider?: string | null
          raw_data?: Json | null
          swell_height_m: number
          visibility_meters: number
          water_temperature_c: number
          wind_direction: string
          wind_speed_knots: number
        }
        Update: {
          advisory_notes?: string | null
          air_temperature_c?: number
          bulletin_date?: string
          coast_guard_cleared?: boolean
          created_at?: string
          harbor_location?: string
          id?: string
          is_available?: boolean | null
          provider?: string | null
          raw_data?: Json | null
          swell_height_m?: number
          visibility_meters?: number
          water_temperature_c?: number
          wind_direction?: string
          wind_speed_knots?: number
        }
        Relationships: []
      }
      whatsapp_provider_status_events: {
        Row: {
          error_code: string | null
          event_key: string
          failure_reason: string | null
          provider_event_at: string
          provider_message_id: string
          received_at: string
          status: string
        }
        ComputedFields: never
        Insert: {
          error_code?: string | null
          event_key: string
          failure_reason?: string | null
          provider_event_at: string
          provider_message_id: string
          received_at?: string
          status: string
        }
        Update: {
          error_code?: string | null
          event_key?: string
          failure_reason?: string | null
          provider_event_at?: string
          provider_message_id?: string
          received_at?: string
          status?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      acquire_background_worker_lease: {
        Args: {
          p_lease_seconds?: number
          p_owner_id: string
          p_worker_name: string
        }
        Returns: boolean
      }
      admin_assign_user_roles: {
        Args: { p_role_slugs: string[]; p_user_id: string }
        Returns: Json
      }
      admin_delete_access_role: { Args: { p_slug: string }; Returns: Json }
      admin_list_access_control: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      admin_resolve_booking_cancellation: {
        Args: { p_decision: string; p_reason?: string; p_reference: string }
        Returns: Json
      }
      admin_upsert_access_role: {
        Args: {
          p_description: string
          p_name: string
          p_permission_keys: string[]
          p_slug: string
        }
        Returns: Json
      }
      archive_booking_notification_message: {
        Args: { p_msg_id: number }
        Returns: boolean
      }
      check_atomic_rate_limit: {
        Args: {
          p_action: string
          p_error_message: string
          p_identifier: string
          p_max_hits: number
          p_window_interval: string
        }
        Returns: undefined
      }
      convert_inquiry_to_lead: {
        Args: { p_inquiry_id: string }
        Returns: {
          assigned_staff_id: string | null
          assigned_staff_name: string | null
          contact_attempts_count: number
          country: string | null
          created_at: string
          currency: string
          customer_id: string | null
          destination: string | null
          email: string | null
          estimated_value: number
          follow_up_date: string | null
          hotel: string | null
          id: string
          interested_tour_id: string | null
          interested_tour_title: string | null
          last_contact_at: string | null
          lost_reason: string | null
          name: string
          notes: string | null
          number_of_guests: number
          phone: string | null
          score: number
          source: string
          stage: string
          status: string
          tags: string[] | null
          travel_date: string | null
          updated_at: string
          whatsapp: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "leads"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      create_booking_atomic: {
        Args: {
          p_adult_count: number
          p_booking_date: string
          p_child_count?: number
          p_coupon_code?: string
          p_customer_country?: string
          p_customer_email?: string
          p_customer_first_name?: string
          p_customer_hotel?: string
          p_customer_last_name?: string
          p_customer_phone?: string
          p_extras?: Json
          p_idempotency_key?: string
          p_infant_count?: number
          p_payment_method?: string
          p_pickup_location_id?: string
          p_pickup_room_number?: string
          p_special_requests?: string
          p_tour_identifier: string
        }
        Returns: Json
      }
      create_booking_atomic_with_departure: {
        Args: {
          p_adult_count: number
          p_booking_date: string
          p_child_count: number
          p_coupon_code: string
          p_customer_country: string
          p_customer_email: string
          p_customer_first_name: string
          p_customer_hotel: string
          p_customer_last_name: string
          p_customer_locale: string
          p_customer_phone: string
          p_departure_id: string
          p_extras: Json
          p_idempotency_key: string
          p_infant_count: number
          p_payment_method: string
          p_pickup_location_id: string
          p_pickup_room_number: string
          p_special_requests: string
          p_tour_identifier: string
          p_tour_language: string
        }
        Returns: Json
      }
      create_booking_atomic_with_language: {
        Args: {
          p_adult_count: number
          p_booking_date: string
          p_child_count: number
          p_coupon_code: string
          p_customer_country: string
          p_customer_email: string
          p_customer_first_name: string
          p_customer_hotel: string
          p_customer_last_name: string
          p_customer_phone: string
          p_extras: Json
          p_idempotency_key: string
          p_infant_count: number
          p_payment_method: string
          p_pickup_location_id: string
          p_pickup_room_number: string
          p_special_requests: string
          p_tour_identifier: string
          p_tour_language: string
        }
        Returns: Json
      }
      create_booking_atomic_with_locale: {
        Args: {
          p_adult_count: number
          p_booking_date: string
          p_child_count: number
          p_coupon_code: string
          p_customer_country: string
          p_customer_email: string
          p_customer_first_name: string
          p_customer_hotel: string
          p_customer_last_name: string
          p_customer_locale: string
          p_customer_phone: string
          p_extras: Json
          p_idempotency_key: string
          p_infant_count: number
          p_payment_method: string
          p_pickup_location_id: string
          p_pickup_room_number: string
          p_special_requests: string
          p_tour_identifier: string
          p_tour_language: string
        }
        Returns: Json
      }
      delete_booking_notification_message: {
        Args: { p_msg_id: number }
        Returns: boolean
      }
      erase_visitor_analytics: {
        Args: {
          p_actor: string
          p_identifier: string
          p_identifier_type: string
        }
        Returns: Json
      }
      get_executive_bi_metrics: {
        Args: { p_end_date: string; p_start_date: string }
        Returns: Json
      }
      get_my_access_context: { Args: Record<PropertyKey, never>; Returns: Json }
      get_tour_availability_schedule: {
        Args: {
          p_end_date: string
          p_start_date: string
          p_tour_identifier: string
        }
        Returns: {
          booked_count: number
          date: string
          departure_time: string
          is_available: boolean
          is_blackout: boolean
          max_capacity: number
          notes: string
          remaining_capacity: number
          status: string
          tour_id: string
        }[]
      }
      get_tour_departure_slots: {
        Args: { p_date: string; p_tour_identifier: string }
        Returns: {
          booked_count: number
          capacity: number
          date: string
          departure_id: string
          end_time: string
          is_available: boolean
          minimum_notice_hours: number
          remaining_capacity: number
          start_time: string
          status: string
          tour_id: string
        }[]
      }
      get_visitor_analytics_overview: {
        Args: { p_since: string }
        Returns: Json
      }
      has_permission: {
        Args: { required_permission: string }
        Returns: boolean
      }
      has_role: { Args: { required_role: string }; Returns: boolean }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_exclusive_departure_available: {
        Args: { p_departure_id: string }
        Returns: boolean
      }
      list_crm_assignable_staff: {
        Args: Record<PropertyKey, never>
        Returns: {
          email: string
          full_name: string
          id: string
        }[]
      }
      lookup_booking_secure: {
        Args: { p_reference: string; p_verification: string }
        Returns: Json
      }
      lookup_booking_secure_with_language: {
        Args: { p_reference: string; p_verification: string }
        Returns: Json
      }
      next_invoice_number: { Args: Record<PropertyKey, never>; Returns: string }
      query_custom_bi_report: { Args: { p_filters: Json }; Returns: Json }
      read_booking_notification_queue: {
        Args: { p_qty?: number }
        Returns: {
          message: Json
          msg_id: number
          read_ct: number
        }[]
      }
      recalculate_customer_stats: {
        Args: { p_customer_id: string }
        Returns: undefined
      }
      record_payment_atomic: {
        Args: {
          p_amount: number
          p_booking_reference: string
          p_currency: string
          p_idempotency_key: string
          p_notes: string
          p_payment_method: string
          p_provider: string
          p_recorded_by: string
          p_status: string
          p_transaction_reference: string
        }
        Returns: Json
      }
      record_visitor_event: {
        Args: {
          p_duration_ms: number
          p_event_data: Json
          p_event_name: string
          p_page_path: string
          p_page_title: string
          p_session_id: string
          p_user_id: string
        }
        Returns: boolean
      }
      record_whatsapp_provider_status: {
        Args: {
          p_error_code?: string
          p_event_at: string
          p_event_key: string
          p_failure_reason?: string
          p_provider_message_id: string
          p_status: string
        }
        Returns: Json
      }
      release_background_worker_lease: {
        Args: { p_owner_id: string; p_worker_name: string }
        Returns: boolean
      }
      replace_extra_tour_assignments_atomic: {
        Args: { p_assignments: Json; p_extra_id: string }
        Returns: Json
      }
      replace_tour_extra_assignments_atomic: {
        Args: { p_assignments: Json; p_tour_id: string }
        Returns: Json
      }
      request_booking_cancellation_secure: {
        Args: { p_reason: string; p_reference: string; p_verification: string }
        Returns: Json
      }
      request_refund_atomic: {
        Args: {
          p_booking_reference: string
          p_currency: string
          p_idempotency_key: string
          p_notes: string
          p_payment_id: string
          p_reason: string
          p_refund_method: string
          p_requested_amount: number
          p_requested_by: string
        }
        Returns: Json
      }
      reserve_exclusive_trip: {
        Args: {
          p_country?: string
          p_departure_id: string
          p_email: string
          p_first_name: string
          p_guest_count: number
          p_hotel?: string
          p_idempotency_key?: string
          p_last_name: string
          p_payment_method?: string
          p_phone: string
          p_special_requests?: string
        }
        Returns: Json
      }
      retry_booking_notification_message: {
        Args: { p_delay_seconds: number; p_msg_id: number }
        Returns: undefined
      }
      save_exclusive_trip_settings: {
        Args: {
          p_currency: string
          p_fixed_trip_price: number
          p_is_active?: boolean
          p_maximum_guests: number
          p_minimum_guests: number
          p_tour_id: string
        }
        Returns: Json
      }
      scan_staff_notifications: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      set_admin_role_by_email: {
        Args: { target_email: string }
        Returns: string
      }
      set_super_admin_role_by_email: {
        Args: { target_email: string }
        Returns: string
      }
      sync_invoice_financial_totals: {
        Args: { p_booking_id: string }
        Returns: undefined
      }
      transition_refund_atomic: {
        Args: {
          p_action: string
          p_actor: string
          p_amount: number
          p_reason: string
          p_refund_id: string
          p_transaction_reference: string
        }
        Returns: Json
      }
      update_exclusive_reservation_status: {
        Args: {
          p_payment_status?: string
          p_reservation_id: string
          p_status?: string
        }
        Returns: Json
      }
      upsert_departure_with_availability: {
        Args: {
          p_capacity: number
          p_date: string
          p_departure_id: string
          p_driver_id: string
          p_end_time: string
          p_guide_id: string
          p_notes: string
          p_start_time: string
          p_status: string
          p_tour_id: string
          p_vessel_id: string
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
