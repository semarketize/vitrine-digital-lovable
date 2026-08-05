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
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      abandoned_carts: {
        Row: {
          cart_items: Json
          cart_total: number
          checkout_step: string | null
          contact_attempts: number | null
          created_at: string | null
          customer_email: string | null
          customer_name: string | null
          customer_phone: string | null
          id: string
          last_contact_at: string | null
          lost_reason: string | null
          notes: string | null
          order_id: string | null
          recovered_at: string | null
          session_id: string
          status: string | null
          store_id: string
          updated_at: string | null
        }
        Insert: {
          cart_items?: Json
          cart_total?: number
          checkout_step?: string | null
          contact_attempts?: number | null
          created_at?: string | null
          customer_email?: string | null
          customer_name?: string | null
          customer_phone?: string | null
          id?: string
          last_contact_at?: string | null
          lost_reason?: string | null
          notes?: string | null
          order_id?: string | null
          recovered_at?: string | null
          session_id: string
          status?: string | null
          store_id: string
          updated_at?: string | null
        }
        Update: {
          cart_items?: Json
          cart_total?: number
          checkout_step?: string | null
          contact_attempts?: number | null
          created_at?: string | null
          customer_email?: string | null
          customer_name?: string | null
          customer_phone?: string | null
          id?: string
          last_contact_at?: string | null
          lost_reason?: string | null
          notes?: string | null
          order_id?: string | null
          recovered_at?: string | null
          session_id?: string
          status?: string | null
          store_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "abandoned_carts_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "abandoned_carts_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "abandoned_carts_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores_public"
            referencedColumns: ["id"]
          },
        ]
      }
      admin_audit_logs: {
        Row: {
          action_type: string
          admin_user_id: string
          created_at: string | null
          details: Json | null
          id: string
          target_id: string | null
          target_type: string
        }
        Insert: {
          action_type: string
          admin_user_id: string
          created_at?: string | null
          details?: Json | null
          id?: string
          target_id?: string | null
          target_type: string
        }
        Update: {
          action_type?: string
          admin_user_id?: string
          created_at?: string | null
          details?: Json | null
          id?: string
          target_id?: string | null
          target_type?: string
        }
        Relationships: []
      }
      admin_sessions: {
        Row: {
          created_at: string | null
          id: string
          ip_address: string | null
          is_active: boolean | null
          last_activity_at: string | null
          user_agent: string | null
          user_email: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          ip_address?: string | null
          is_active?: boolean | null
          last_activity_at?: string | null
          user_agent?: string | null
          user_email?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          ip_address?: string | null
          is_active?: boolean | null
          last_activity_at?: string | null
          user_agent?: string | null
          user_email?: string | null
          user_id?: string
        }
        Relationships: []
      }
      announcements: {
        Row: {
          content: string
          created_at: string | null
          id: string
          is_active: boolean | null
          link_url: string | null
          title: string
          updated_at: string | null
        }
        Insert: {
          content: string
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          link_url?: string | null
          title: string
          updated_at?: string | null
        }
        Update: {
          content?: string
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          link_url?: string | null
          title?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      cash_movements: {
        Row: {
          amount: number
          cash_register_id: string
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          order_id: string | null
          payment_method: string | null
          store_id: string
          type: string
        }
        Insert: {
          amount: number
          cash_register_id: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          order_id?: string | null
          payment_method?: string | null
          store_id: string
          type: string
        }
        Update: {
          amount?: number
          cash_register_id?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          order_id?: string | null
          payment_method?: string | null
          store_id?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "cash_movements_cash_register_id_fkey"
            columns: ["cash_register_id"]
            isOneToOne: false
            referencedRelation: "cash_registers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cash_movements_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cash_movements_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cash_movements_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores_public"
            referencedColumns: ["id"]
          },
        ]
      }
      cash_registers: {
        Row: {
          closed_at: string | null
          closing_amount: number | null
          created_at: string
          difference: number | null
          expected_amount: number | null
          id: string
          notes: string | null
          opened_at: string
          opened_by: string
          opening_amount: number
          status: string
          store_id: string
          updated_at: string
        }
        Insert: {
          closed_at?: string | null
          closing_amount?: number | null
          created_at?: string
          difference?: number | null
          expected_amount?: number | null
          id?: string
          notes?: string | null
          opened_at?: string
          opened_by: string
          opening_amount?: number
          status?: string
          store_id: string
          updated_at?: string
        }
        Update: {
          closed_at?: string | null
          closing_amount?: number | null
          created_at?: string
          difference?: number | null
          expected_amount?: number | null
          id?: string
          notes?: string | null
          opened_at?: string
          opened_by?: string
          opening_amount?: number
          status?: string
          store_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "cash_registers_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cash_registers_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores_public"
            referencedColumns: ["id"]
          },
        ]
      }
      city_delivery_fees: {
        Row: {
          city_name: string
          created_at: string | null
          id: string
          price: number
          store_id: string
        }
        Insert: {
          city_name: string
          created_at?: string | null
          id?: string
          price: number
          store_id: string
        }
        Update: {
          city_name?: string
          created_at?: string | null
          id?: string
          price?: number
          store_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "city_delivery_fees_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "city_delivery_fees_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores_public"
            referencedColumns: ["id"]
          },
        ]
      }
      compliance_requests: {
        Row: {
          completed_at: string | null
          created_at: string | null
          id: string
          notes: string | null
          processed_at: string | null
          processed_by: string | null
          request_type: string
          requested_data: Json | null
          status: string | null
          user_email: string | null
          user_id: string
          user_name: string | null
        }
        Insert: {
          completed_at?: string | null
          created_at?: string | null
          id?: string
          notes?: string | null
          processed_at?: string | null
          processed_by?: string | null
          request_type: string
          requested_data?: Json | null
          status?: string | null
          user_email?: string | null
          user_id: string
          user_name?: string | null
        }
        Update: {
          completed_at?: string | null
          created_at?: string | null
          id?: string
          notes?: string | null
          processed_at?: string | null
          processed_by?: string | null
          request_type?: string
          requested_data?: Json | null
          status?: string | null
          user_email?: string | null
          user_id?: string
          user_name?: string | null
        }
        Relationships: []
      }
      coupon_usage_history: {
        Row: {
          coupon_id: string
          created_at: string
          customer_document: string | null
          customer_email: string | null
          customer_id: string | null
          discount_applied: number
          id: string
          order_id: string | null
          store_id: string
          used_at: string
        }
        Insert: {
          coupon_id: string
          created_at?: string
          customer_document?: string | null
          customer_email?: string | null
          customer_id?: string | null
          discount_applied?: number
          id?: string
          order_id?: string | null
          store_id: string
          used_at?: string
        }
        Update: {
          coupon_id?: string
          created_at?: string
          customer_document?: string | null
          customer_email?: string | null
          customer_id?: string | null
          discount_applied?: number
          id?: string
          order_id?: string | null
          store_id?: string
          used_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "coupon_usage_history_coupon_id_fkey"
            columns: ["coupon_id"]
            isOneToOne: false
            referencedRelation: "discount_coupons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "coupon_usage_history_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "coupon_usage_history_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "coupon_usage_history_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "coupon_usage_history_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores_public"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_addresses: {
        Row: {
          city: string
          complement: string | null
          created_at: string | null
          customer_id: string
          id: string
          is_default: boolean | null
          label: string
          neighborhood: string
          number: string | null
          state: string
          street: string
          updated_at: string | null
          zip_code: string
        }
        Insert: {
          city: string
          complement?: string | null
          created_at?: string | null
          customer_id: string
          id?: string
          is_default?: boolean | null
          label?: string
          neighborhood: string
          number?: string | null
          state: string
          street: string
          updated_at?: string | null
          zip_code: string
        }
        Update: {
          city?: string
          complement?: string | null
          created_at?: string | null
          customer_id?: string
          id?: string
          is_default?: boolean | null
          label?: string
          neighborhood?: string
          number?: string | null
          state?: string
          street?: string
          updated_at?: string | null
          zip_code?: string
        }
        Relationships: [
          {
            foreignKeyName: "customer_addresses_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_content_preferences: {
        Row: {
          created_at: string
          customer_id: string
          id: string
          onboarding_complete: boolean | null
          preferred_categories: string[] | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          customer_id: string
          id?: string
          onboarding_complete?: boolean | null
          preferred_categories?: string[] | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          customer_id?: string
          id?: string
          onboarding_complete?: boolean | null
          preferred_categories?: string[] | null
          updated_at?: string
        }
        Relationships: []
      }
      customer_favorites: {
        Row: {
          created_at: string | null
          customer_id: string
          id: string
          product_id: string | null
          store_id: string | null
        }
        Insert: {
          created_at?: string | null
          customer_id: string
          id?: string
          product_id?: string | null
          store_id?: string | null
        }
        Update: {
          created_at?: string | null
          customer_id?: string
          id?: string
          product_id?: string | null
          store_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "customer_favorites_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customer_favorites_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customer_favorites_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores_public"
            referencedColumns: ["id"]
          },
        ]
      }
      customers: {
        Row: {
          created_at: string | null
          email: string
          id: string
          is_suspended: boolean | null
          name: string
          phone: string
          suspended_at: string | null
          suspended_by: string | null
          suspended_reason: string | null
          updated_at: string | null
          zip_code: string | null
        }
        Insert: {
          created_at?: string | null
          email: string
          id: string
          is_suspended?: boolean | null
          name: string
          phone: string
          suspended_at?: string | null
          suspended_by?: string | null
          suspended_reason?: string | null
          updated_at?: string | null
          zip_code?: string | null
        }
        Update: {
          created_at?: string | null
          email?: string
          id?: string
          is_suspended?: boolean | null
          name?: string
          phone?: string
          suspended_at?: string | null
          suspended_by?: string | null
          suspended_reason?: string | null
          updated_at?: string | null
          zip_code?: string | null
        }
        Relationships: []
      }
      delivery_zones: {
        Row: {
          created_at: string | null
          id: string
          km_end: number
          km_start: number
          price: number
          store_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          km_end: number
          km_start: number
          price: number
          store_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          km_end?: number
          km_start?: number
          price?: number
          store_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "delivery_zones_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "delivery_zones_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores_public"
            referencedColumns: ["id"]
          },
        ]
      }
      discount_coupons: {
        Row: {
          code: string
          created_at: string | null
          description: string | null
          discount_type: Database["public"]["Enums"]["discount_type"]
          discount_value: number
          id: string
          is_active: boolean | null
          max_discount_amount: number | null
          min_purchase_amount: number | null
          show_on_marketplace: boolean | null
          show_on_store: boolean | null
          store_id: string
          updated_at: string | null
          usage_count: number | null
          usage_limit: number | null
          usage_limit_per_customer: number | null
          usage_type: string | null
          valid_from: string | null
          valid_until: string | null
        }
        Insert: {
          code: string
          created_at?: string | null
          description?: string | null
          discount_type: Database["public"]["Enums"]["discount_type"]
          discount_value: number
          id?: string
          is_active?: boolean | null
          max_discount_amount?: number | null
          min_purchase_amount?: number | null
          show_on_marketplace?: boolean | null
          show_on_store?: boolean | null
          store_id: string
          updated_at?: string | null
          usage_count?: number | null
          usage_limit?: number | null
          usage_limit_per_customer?: number | null
          usage_type?: string | null
          valid_from?: string | null
          valid_until?: string | null
        }
        Update: {
          code?: string
          created_at?: string | null
          description?: string | null
          discount_type?: Database["public"]["Enums"]["discount_type"]
          discount_value?: number
          id?: string
          is_active?: boolean | null
          max_discount_amount?: number | null
          min_purchase_amount?: number | null
          show_on_marketplace?: boolean | null
          show_on_store?: boolean | null
          store_id?: string
          updated_at?: string | null
          usage_count?: number | null
          usage_limit?: number | null
          usage_limit_per_customer?: number | null
          usage_type?: string | null
          valid_from?: string | null
          valid_until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "discount_coupons_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "discount_coupons_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores_public"
            referencedColumns: ["id"]
          },
        ]
      }
      email_logs: {
        Row: {
          email_type: string
          error_message: string | null
          id: string
          order_id: string | null
          recipient_email: string
          sent_at: string | null
          status: string | null
          store_id: string | null
        }
        Insert: {
          email_type: string
          error_message?: string | null
          id?: string
          order_id?: string | null
          recipient_email: string
          sent_at?: string | null
          status?: string | null
          store_id?: string | null
        }
        Update: {
          email_type?: string
          error_message?: string | null
          id?: string
          order_id?: string | null
          recipient_email?: string
          sent_at?: string | null
          status?: string | null
          store_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "email_logs_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_logs_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_logs_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores_public"
            referencedColumns: ["id"]
          },
        ]
      }
      external_api_keys: {
        Row: {
          created_at: string
          id: string
          key_hash: string
          key_prefix: string
          last_used_at: string | null
          name: string
          revoked_at: string | null
          scopes: string[]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          key_hash: string
          key_prefix: string
          last_used_at?: string | null
          name?: string
          revoked_at?: string | null
          scopes?: string[]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          key_hash?: string
          key_prefix?: string
          last_used_at?: string | null
          name?: string
          revoked_at?: string | null
          scopes?: string[]
          user_id?: string
        }
        Relationships: []
      }
      featured_stores: {
        Row: {
          created_at: string | null
          display_order: number | null
          end_date: string | null
          has_date_range: boolean | null
          id: string
          is_active: boolean | null
          start_date: string | null
          store_id: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          display_order?: number | null
          end_date?: string | null
          has_date_range?: boolean | null
          id?: string
          is_active?: boolean | null
          start_date?: string | null
          store_id: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          display_order?: number | null
          end_date?: string | null
          has_date_range?: boolean | null
          id?: string
          is_active?: boolean | null
          start_date?: string | null
          store_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "featured_stores_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: true
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "featured_stores_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: true
            referencedRelation: "stores_public"
            referencedColumns: ["id"]
          },
        ]
      }
      marketing_banners: {
        Row: {
          admin_image_url: string | null
          admin_mobile_image_url: string | null
          created_at: string | null
          display_order: number | null
          end_date: string | null
          has_date_range: boolean | null
          id: string
          image_url: string
          is_active: boolean | null
          link_url: string | null
          mobile_image_url: string | null
          mobile_only: boolean | null
          page_placement: string | null
          position: string | null
          start_date: string | null
          target_categories: string[] | null
          target_cities: string[] | null
          target_states: string[] | null
          target_type: string | null
          title: string
          updated_at: string | null
        }
        Insert: {
          admin_image_url?: string | null
          admin_mobile_image_url?: string | null
          created_at?: string | null
          display_order?: number | null
          end_date?: string | null
          has_date_range?: boolean | null
          id?: string
          image_url: string
          is_active?: boolean | null
          link_url?: string | null
          mobile_image_url?: string | null
          mobile_only?: boolean | null
          page_placement?: string | null
          position?: string | null
          start_date?: string | null
          target_categories?: string[] | null
          target_cities?: string[] | null
          target_states?: string[] | null
          target_type?: string | null
          title: string
          updated_at?: string | null
        }
        Update: {
          admin_image_url?: string | null
          admin_mobile_image_url?: string | null
          created_at?: string | null
          display_order?: number | null
          end_date?: string | null
          has_date_range?: boolean | null
          id?: string
          image_url?: string
          is_active?: boolean | null
          link_url?: string | null
          mobile_image_url?: string | null
          mobile_only?: boolean | null
          page_placement?: string | null
          position?: string | null
          start_date?: string | null
          target_categories?: string[] | null
          target_cities?: string[] | null
          target_states?: string[] | null
          target_type?: string | null
          title?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      marketing_notifications: {
        Row: {
          created_at: string | null
          end_date: string | null
          has_date_range: boolean | null
          id: string
          is_active: boolean | null
          link_url: string | null
          message: string
          start_date: string | null
          target_audience: string | null
          target_store_id: string | null
          title: string
          type: string | null
        }
        Insert: {
          created_at?: string | null
          end_date?: string | null
          has_date_range?: boolean | null
          id?: string
          is_active?: boolean | null
          link_url?: string | null
          message: string
          start_date?: string | null
          target_audience?: string | null
          target_store_id?: string | null
          title: string
          type?: string | null
        }
        Update: {
          created_at?: string | null
          end_date?: string | null
          has_date_range?: boolean | null
          id?: string
          is_active?: boolean | null
          link_url?: string | null
          message?: string
          start_date?: string | null
          target_audience?: string | null
          target_store_id?: string | null
          title?: string
          type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "marketing_notifications_target_store_id_fkey"
            columns: ["target_store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketing_notifications_target_store_id_fkey"
            columns: ["target_store_id"]
            isOneToOne: false
            referencedRelation: "stores_public"
            referencedColumns: ["id"]
          },
        ]
      }
      marketing_popups: {
        Row: {
          button_text: string | null
          button_url: string | null
          content: string | null
          created_at: string | null
          display_frequency: string | null
          end_date: string | null
          has_date_range: boolean | null
          id: string
          image_height: string | null
          image_link_url: string | null
          image_url: string | null
          is_active: boolean | null
          popup_type: string | null
          position: string | null
          start_date: string | null
          target_cities: string[] | null
          target_states: string[] | null
          target_type: string | null
          title: string | null
          updated_at: string | null
        }
        Insert: {
          button_text?: string | null
          button_url?: string | null
          content?: string | null
          created_at?: string | null
          display_frequency?: string | null
          end_date?: string | null
          has_date_range?: boolean | null
          id?: string
          image_height?: string | null
          image_link_url?: string | null
          image_url?: string | null
          is_active?: boolean | null
          popup_type?: string | null
          position?: string | null
          start_date?: string | null
          target_cities?: string[] | null
          target_states?: string[] | null
          target_type?: string | null
          title?: string | null
          updated_at?: string | null
        }
        Update: {
          button_text?: string | null
          button_url?: string | null
          content?: string | null
          created_at?: string | null
          display_frequency?: string | null
          end_date?: string | null
          has_date_range?: boolean | null
          id?: string
          image_height?: string | null
          image_link_url?: string | null
          image_url?: string | null
          is_active?: boolean | null
          popup_type?: string | null
          position?: string | null
          start_date?: string | null
          target_cities?: string[] | null
          target_states?: string[] | null
          target_type?: string | null
          title?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      marketplace_business_profiles: {
        Row: {
          banner_url: string | null
          business_hours: Json | null
          business_segment: string | null
          business_type: string
          city: string
          complement: string | null
          contact_form_config: Json | null
          created_at: string | null
          cta_button_label: string | null
          cta_button_url: string | null
          description: string | null
          id: string
          is_published: boolean | null
          is_verified: boolean | null
          logo_url: string | null
          name: string
          neighborhood: string | null
          rating_average: number | null
          rating_count: number | null
          show_business_hours: boolean | null
          show_contact_form: boolean | null
          show_coupons: boolean | null
          show_cta_button: boolean | null
          show_gallery: boolean | null
          show_offers: boolean | null
          show_reviews: boolean | null
          slug: string
          social_links: Json | null
          state: string | null
          store_id: string | null
          street: string | null
          street_number: string | null
          updated_at: string | null
          use_store_data: boolean | null
          user_id: string
          whatsapp: string | null
          zip_code: string | null
        }
        Insert: {
          banner_url?: string | null
          business_hours?: Json | null
          business_segment?: string | null
          business_type?: string
          city: string
          complement?: string | null
          contact_form_config?: Json | null
          created_at?: string | null
          cta_button_label?: string | null
          cta_button_url?: string | null
          description?: string | null
          id?: string
          is_published?: boolean | null
          is_verified?: boolean | null
          logo_url?: string | null
          name: string
          neighborhood?: string | null
          rating_average?: number | null
          rating_count?: number | null
          show_business_hours?: boolean | null
          show_contact_form?: boolean | null
          show_coupons?: boolean | null
          show_cta_button?: boolean | null
          show_gallery?: boolean | null
          show_offers?: boolean | null
          show_reviews?: boolean | null
          slug: string
          social_links?: Json | null
          state?: string | null
          store_id?: string | null
          street?: string | null
          street_number?: string | null
          updated_at?: string | null
          use_store_data?: boolean | null
          user_id: string
          whatsapp?: string | null
          zip_code?: string | null
        }
        Update: {
          banner_url?: string | null
          business_hours?: Json | null
          business_segment?: string | null
          business_type?: string
          city?: string
          complement?: string | null
          contact_form_config?: Json | null
          created_at?: string | null
          cta_button_label?: string | null
          cta_button_url?: string | null
          description?: string | null
          id?: string
          is_published?: boolean | null
          is_verified?: boolean | null
          logo_url?: string | null
          name?: string
          neighborhood?: string | null
          rating_average?: number | null
          rating_count?: number | null
          show_business_hours?: boolean | null
          show_contact_form?: boolean | null
          show_coupons?: boolean | null
          show_cta_button?: boolean | null
          show_gallery?: boolean | null
          show_offers?: boolean | null
          show_reviews?: boolean | null
          slug?: string
          social_links?: Json | null
          state?: string | null
          store_id?: string | null
          street?: string | null
          street_number?: string | null
          updated_at?: string | null
          use_store_data?: boolean | null
          user_id?: string
          whatsapp?: string | null
          zip_code?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "marketplace_business_profiles_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketplace_business_profiles_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores_public"
            referencedColumns: ["id"]
          },
        ]
      }
      marketplace_categories: {
        Row: {
          color: string
          created_at: string | null
          description: string | null
          display_type: string
          icon: string
          id: string
          image_url: string | null
          is_active: boolean | null
          label: string
          level: number
          name: string
          order_position: number | null
          parent_category_id: string | null
          show_in_carousel: boolean | null
          slug: string
          stores_count: number | null
          updated_at: string | null
        }
        Insert: {
          color?: string
          created_at?: string | null
          description?: string | null
          display_type?: string
          icon?: string
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          label: string
          level?: number
          name: string
          order_position?: number | null
          parent_category_id?: string | null
          show_in_carousel?: boolean | null
          slug: string
          stores_count?: number | null
          updated_at?: string | null
        }
        Update: {
          color?: string
          created_at?: string | null
          description?: string | null
          display_type?: string
          icon?: string
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          label?: string
          level?: number
          name?: string
          order_position?: number | null
          parent_category_id?: string | null
          show_in_carousel?: boolean | null
          slug?: string
          stores_count?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "marketplace_categories_parent_category_id_fkey"
            columns: ["parent_category_id"]
            isOneToOne: false
            referencedRelation: "marketplace_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      marketplace_cities: {
        Row: {
          created_at: string | null
          id: string
          is_active: boolean | null
          name: string
          slug: string
          state: string | null
          state_name: string | null
          stores_count: number | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          slug: string
          state?: string | null
          state_name?: string | null
          stores_count?: number | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          slug?: string
          state?: string | null
          state_name?: string | null
          stores_count?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      marketplace_contact_requests: {
        Row: {
          created_at: string | null
          custom_fields: Json | null
          customer_email: string | null
          customer_name: string
          customer_phone: string | null
          id: string
          message: string
          notes: string | null
          profile_id: string | null
          status: string | null
          store_id: string | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          custom_fields?: Json | null
          customer_email?: string | null
          customer_name: string
          customer_phone?: string | null
          id?: string
          message: string
          notes?: string | null
          profile_id?: string | null
          status?: string | null
          store_id?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          custom_fields?: Json | null
          customer_email?: string | null
          customer_name?: string
          customer_phone?: string | null
          id?: string
          message?: string
          notes?: string | null
          profile_id?: string | null
          status?: string | null
          store_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "marketplace_contact_requests_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "marketplace_business_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketplace_contact_requests_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "marketplace_listings_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketplace_contact_requests_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketplace_contact_requests_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores_public"
            referencedColumns: ["id"]
          },
        ]
      }
      marketplace_coupons: {
        Row: {
          code: string
          coupon_id: string | null
          created_at: string | null
          description: string | null
          discount_type: string
          discount_value: number
          end_date: string | null
          id: string
          is_active: boolean | null
          max_uses: number | null
          min_order_value: number | null
          profile_id: string
          start_date: string | null
          usage_type: string | null
          used_count: number | null
        }
        Insert: {
          code: string
          coupon_id?: string | null
          created_at?: string | null
          description?: string | null
          discount_type?: string
          discount_value: number
          end_date?: string | null
          id?: string
          is_active?: boolean | null
          max_uses?: number | null
          min_order_value?: number | null
          profile_id: string
          start_date?: string | null
          usage_type?: string | null
          used_count?: number | null
        }
        Update: {
          code?: string
          coupon_id?: string | null
          created_at?: string | null
          description?: string | null
          discount_type?: string
          discount_value?: number
          end_date?: string | null
          id?: string
          is_active?: boolean | null
          max_uses?: number | null
          min_order_value?: number | null
          profile_id?: string
          start_date?: string | null
          usage_type?: string | null
          used_count?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "marketplace_coupons_coupon_id_fkey"
            columns: ["coupon_id"]
            isOneToOne: true
            referencedRelation: "discount_coupons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketplace_coupons_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "marketplace_business_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketplace_coupons_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "marketplace_listings_public"
            referencedColumns: ["id"]
          },
        ]
      }
      marketplace_featured_banners: {
        Row: {
          created_at: string | null
          display_order: number | null
          end_date: string | null
          has_date_range: boolean | null
          id: string
          image_url: string
          is_active: boolean | null
          link_url: string | null
          mobile_image_url: string | null
          start_date: string | null
          target_cities: string[] | null
          target_states: string[] | null
          target_type: string | null
          title: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          display_order?: number | null
          end_date?: string | null
          has_date_range?: boolean | null
          id?: string
          image_url: string
          is_active?: boolean | null
          link_url?: string | null
          mobile_image_url?: string | null
          start_date?: string | null
          target_cities?: string[] | null
          target_states?: string[] | null
          target_type?: string | null
          title: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          display_order?: number | null
          end_date?: string | null
          has_date_range?: boolean | null
          id?: string
          image_url?: string
          is_active?: boolean | null
          link_url?: string | null
          mobile_image_url?: string | null
          start_date?: string | null
          target_cities?: string[] | null
          target_states?: string[] | null
          target_type?: string | null
          title?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      marketplace_gallery: {
        Row: {
          caption: string | null
          created_at: string | null
          id: string
          image_url: string
          is_active: boolean | null
          order_position: number | null
          profile_id: string | null
          store_id: string | null
        }
        Insert: {
          caption?: string | null
          created_at?: string | null
          id?: string
          image_url: string
          is_active?: boolean | null
          order_position?: number | null
          profile_id?: string | null
          store_id?: string | null
        }
        Update: {
          caption?: string | null
          created_at?: string | null
          id?: string
          image_url?: string
          is_active?: boolean | null
          order_position?: number | null
          profile_id?: string | null
          store_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "marketplace_gallery_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "marketplace_business_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketplace_gallery_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "marketplace_listings_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketplace_gallery_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketplace_gallery_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores_public"
            referencedColumns: ["id"]
          },
        ]
      }
      marketplace_highlights: {
        Row: {
          created_at: string | null
          destination_message: string | null
          destination_type: string
          destination_url: string | null
          end_date: string | null
          id: string
          image_url: string
          is_active: boolean | null
          order_position: number | null
          profile_id: string | null
          start_date: string | null
          store_id: string
          title: string | null
        }
        Insert: {
          created_at?: string | null
          destination_message?: string | null
          destination_type: string
          destination_url?: string | null
          end_date?: string | null
          id?: string
          image_url: string
          is_active?: boolean | null
          order_position?: number | null
          profile_id?: string | null
          start_date?: string | null
          store_id: string
          title?: string | null
        }
        Update: {
          created_at?: string | null
          destination_message?: string | null
          destination_type?: string
          destination_url?: string | null
          end_date?: string | null
          id?: string
          image_url?: string
          is_active?: boolean | null
          order_position?: number | null
          profile_id?: string | null
          start_date?: string | null
          store_id?: string
          title?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "marketplace_highlights_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "marketplace_business_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketplace_highlights_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "marketplace_listings_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketplace_highlights_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketplace_highlights_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores_public"
            referencedColumns: ["id"]
          },
        ]
      }
      marketplace_items: {
        Row: {
          category: string | null
          created_at: string | null
          current_price: number
          description: string | null
          id: string
          images: Json | null
          is_active: boolean | null
          is_featured: boolean | null
          is_promotion: boolean | null
          item_type: string
          name: string
          order_position: number | null
          original_price: number | null
          product_id: string | null
          profile_id: string
          promotion_end_date: string | null
          promotion_start_date: string | null
          tags: string[] | null
          updated_at: string | null
        }
        Insert: {
          category?: string | null
          created_at?: string | null
          current_price?: number
          description?: string | null
          id?: string
          images?: Json | null
          is_active?: boolean | null
          is_featured?: boolean | null
          is_promotion?: boolean | null
          item_type?: string
          name: string
          order_position?: number | null
          original_price?: number | null
          product_id?: string | null
          profile_id: string
          promotion_end_date?: string | null
          promotion_start_date?: string | null
          tags?: string[] | null
          updated_at?: string | null
        }
        Update: {
          category?: string | null
          created_at?: string | null
          current_price?: number
          description?: string | null
          id?: string
          images?: Json | null
          is_active?: boolean | null
          is_featured?: boolean | null
          is_promotion?: boolean | null
          item_type?: string
          name?: string
          order_position?: number | null
          original_price?: number | null
          product_id?: string | null
          profile_id?: string
          promotion_end_date?: string | null
          promotion_start_date?: string | null
          tags?: string[] | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "marketplace_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: true
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketplace_items_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "marketplace_business_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketplace_items_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "marketplace_listings_public"
            referencedColumns: ["id"]
          },
        ]
      }
      marketplace_store_profiles: {
        Row: {
          banner_url: string | null
          created_at: string | null
          cta_button_label: string | null
          cta_button_url: string | null
          facebook_url: string | null
          google_maps_url: string | null
          id: string
          instagram_url: string | null
          is_published: boolean | null
          show_business_hours: boolean | null
          show_contact_form: boolean | null
          show_coupons: boolean | null
          show_cta_button: boolean | null
          show_gallery: boolean | null
          show_offers: boolean | null
          show_reviews: boolean | null
          store_id: string
          tiktok_url: string | null
          updated_at: string | null
          website_url: string | null
        }
        Insert: {
          banner_url?: string | null
          created_at?: string | null
          cta_button_label?: string | null
          cta_button_url?: string | null
          facebook_url?: string | null
          google_maps_url?: string | null
          id?: string
          instagram_url?: string | null
          is_published?: boolean | null
          show_business_hours?: boolean | null
          show_contact_form?: boolean | null
          show_coupons?: boolean | null
          show_cta_button?: boolean | null
          show_gallery?: boolean | null
          show_offers?: boolean | null
          show_reviews?: boolean | null
          store_id: string
          tiktok_url?: string | null
          updated_at?: string | null
          website_url?: string | null
        }
        Update: {
          banner_url?: string | null
          created_at?: string | null
          cta_button_label?: string | null
          cta_button_url?: string | null
          facebook_url?: string | null
          google_maps_url?: string | null
          id?: string
          instagram_url?: string | null
          is_published?: boolean | null
          show_business_hours?: boolean | null
          show_contact_form?: boolean | null
          show_coupons?: boolean | null
          show_cta_button?: boolean | null
          show_gallery?: boolean | null
          show_offers?: boolean | null
          show_reviews?: boolean | null
          store_id?: string
          tiktok_url?: string | null
          updated_at?: string | null
          website_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "marketplace_store_profiles_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: true
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketplace_store_profiles_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: true
            referencedRelation: "stores_public"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_preferences: {
        Row: {
          back_in_stock: boolean | null
          coupon_expiring: boolean | null
          created_at: string | null
          email_enabled: boolean | null
          id: string
          price_drops: boolean | null
          product_recommendations: boolean | null
          push_enabled: boolean | null
          quiet_hours_end: string | null
          quiet_hours_start: string | null
          store_promotions: boolean | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          back_in_stock?: boolean | null
          coupon_expiring?: boolean | null
          created_at?: string | null
          email_enabled?: boolean | null
          id?: string
          price_drops?: boolean | null
          product_recommendations?: boolean | null
          push_enabled?: boolean | null
          quiet_hours_end?: string | null
          quiet_hours_start?: string | null
          store_promotions?: boolean | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          back_in_stock?: boolean | null
          coupon_expiring?: boolean | null
          created_at?: string | null
          email_enabled?: boolean | null
          id?: string
          price_drops?: boolean | null
          product_recommendations?: boolean | null
          push_enabled?: boolean | null
          quiet_hours_end?: string | null
          quiet_hours_start?: string | null
          store_promotions?: boolean | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      notification_read_receipts: {
        Row: {
          id: string
          notification_id: string
          read_at: string
          user_id: string
        }
        Insert: {
          id?: string
          notification_id: string
          read_at?: string
          user_id: string
        }
        Update: {
          id?: string
          notification_id?: string
          read_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_read_receipts_notification_id_fkey"
            columns: ["notification_id"]
            isOneToOne: false
            referencedRelation: "marketing_notifications"
            referencedColumns: ["id"]
          },
        ]
      }
      order_items: {
        Row: {
          cost_price: number | null
          created_at: string | null
          id: string
          order_id: string
          product_id: string | null
          product_name: string
          quantity: number
          total_price: number
          unit_price: number
          variant_id: string | null
          variant_name: string | null
          variant_sku: string | null
        }
        Insert: {
          cost_price?: number | null
          created_at?: string | null
          id?: string
          order_id: string
          product_id?: string | null
          product_name: string
          quantity: number
          total_price: number
          unit_price: number
          variant_id?: string | null
          variant_name?: string | null
          variant_sku?: string | null
        }
        Update: {
          cost_price?: number | null
          created_at?: string | null
          id?: string
          order_id?: string
          product_id?: string | null
          product_name?: string
          quantity?: number
          total_price?: number
          unit_price?: number
          variant_id?: string | null
          variant_name?: string | null
          variant_sku?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          coupon_code: string | null
          created_at: string | null
          customer_document: string | null
          customer_id: string | null
          customer_name: string
          customer_phone: string
          customer_type: Database["public"]["Enums"]["customer_type"]
          delivery_address: string | null
          delivery_option: Database["public"]["Enums"]["delivery_option"]
          delivery_zip_code: string | null
          discount_amount: number | null
          id: string
          internal_notes: string | null
          order_number: string
          payment_discount: number | null
          payment_method: string | null
          shipping_fee: number | null
          status: Database["public"]["Enums"]["order_status"] | null
          store_id: string
          subtotal: number
          total_amount: number
          updated_at: string | null
        }
        Insert: {
          coupon_code?: string | null
          created_at?: string | null
          customer_document?: string | null
          customer_id?: string | null
          customer_name: string
          customer_phone: string
          customer_type: Database["public"]["Enums"]["customer_type"]
          delivery_address?: string | null
          delivery_option: Database["public"]["Enums"]["delivery_option"]
          delivery_zip_code?: string | null
          discount_amount?: number | null
          id?: string
          internal_notes?: string | null
          order_number: string
          payment_discount?: number | null
          payment_method?: string | null
          shipping_fee?: number | null
          status?: Database["public"]["Enums"]["order_status"] | null
          store_id: string
          subtotal: number
          total_amount: number
          updated_at?: string | null
        }
        Update: {
          coupon_code?: string | null
          created_at?: string | null
          customer_document?: string | null
          customer_id?: string | null
          customer_name?: string
          customer_phone?: string
          customer_type?: Database["public"]["Enums"]["customer_type"]
          delivery_address?: string | null
          delivery_option?: Database["public"]["Enums"]["delivery_option"]
          delivery_zip_code?: string | null
          discount_amount?: number | null
          id?: string
          internal_notes?: string | null
          order_number?: string
          payment_discount?: number | null
          payment_method?: string | null
          shipping_fee?: number | null
          status?: Database["public"]["Enums"]["order_status"] | null
          store_id?: string
          subtotal?: number
          total_amount?: number
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "orders_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores_public"
            referencedColumns: ["id"]
          },
        ]
      }
      platform_goals: {
        Row: {
          achieved_value: number | null
          created_at: string | null
          created_by: string | null
          id: string
          metric_type: string
          period_end: string
          period_start: string
          period_type: string
          target_value: number
          updated_at: string | null
        }
        Insert: {
          achieved_value?: number | null
          created_at?: string | null
          created_by?: string | null
          id?: string
          metric_type: string
          period_end: string
          period_start: string
          period_type: string
          target_value: number
          updated_at?: string | null
        }
        Update: {
          achieved_value?: number | null
          created_at?: string | null
          created_by?: string | null
          id?: string
          metric_type?: string
          period_end?: string
          period_start?: string
          period_type?: string
          target_value?: number
          updated_at?: string | null
        }
        Relationships: []
      }
      product_availability_alerts: {
        Row: {
          alert_type: string
          created_at: string | null
          id: string
          is_active: boolean | null
          notified_at: string | null
          product_id: string
          target_price: number | null
          user_id: string
        }
        Insert: {
          alert_type?: string
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          notified_at?: string | null
          product_id: string
          target_price?: number | null
          user_id: string
        }
        Update: {
          alert_type?: string
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          notified_at?: string | null
          product_id?: string
          target_price?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_availability_alerts_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_categories: {
        Row: {
          created_at: string | null
          id: string
          level: number
          name: string
          order_position: number | null
          parent_category_id: string | null
          store_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          level?: number
          name: string
          order_position?: number | null
          parent_category_id?: string | null
          store_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          level?: number
          name?: string
          order_position?: number | null
          parent_category_id?: string | null
          store_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_categories_parent_category_id_fkey"
            columns: ["parent_category_id"]
            isOneToOne: false
            referencedRelation: "product_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_categories_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_categories_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores_public"
            referencedColumns: ["id"]
          },
        ]
      }
      product_category_relations: {
        Row: {
          category_id: string
          created_at: string | null
          id: string
          is_primary: boolean | null
          product_id: string
        }
        Insert: {
          category_id: string
          created_at?: string | null
          id?: string
          is_primary?: boolean | null
          product_id: string
        }
        Update: {
          category_id?: string
          created_at?: string | null
          id?: string
          is_primary?: boolean | null
          product_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_category_relations_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "product_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_category_relations_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_images: {
        Row: {
          created_at: string | null
          id: string
          image_url: string
          order_position: number | null
          product_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          image_url: string
          order_position?: number | null
          product_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          image_url?: string
          order_position?: number | null
          product_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_images_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_reviews: {
        Row: {
          comment: string | null
          created_at: string | null
          customer_id: string
          id: string
          is_approved: boolean | null
          is_verified_purchase: boolean | null
          product_id: string
          rating: number
          response_at: string | null
          store_response: string | null
          updated_at: string | null
        }
        Insert: {
          comment?: string | null
          created_at?: string | null
          customer_id: string
          id?: string
          is_approved?: boolean | null
          is_verified_purchase?: boolean | null
          product_id: string
          rating: number
          response_at?: string | null
          store_response?: string | null
          updated_at?: string | null
        }
        Update: {
          comment?: string | null
          created_at?: string | null
          customer_id?: string
          id?: string
          is_approved?: boolean | null
          is_verified_purchase?: boolean | null
          product_id?: string
          rating?: number
          response_at?: string | null
          store_response?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "product_reviews_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_reviews_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_variants: {
        Row: {
          attributes: Json
          created_at: string | null
          id: string
          image_url: string | null
          is_active: boolean | null
          low_stock_threshold: number | null
          order_position: number | null
          price_adjustment: number | null
          product_id: string
          sku: string | null
          stock_quantity: number | null
          updated_at: string | null
          variant_name: string
        }
        Insert: {
          attributes?: Json
          created_at?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          low_stock_threshold?: number | null
          order_position?: number | null
          price_adjustment?: number | null
          product_id: string
          sku?: string | null
          stock_quantity?: number | null
          updated_at?: string | null
          variant_name: string
        }
        Update: {
          attributes?: Json
          created_at?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          low_stock_threshold?: number | null
          order_position?: number | null
          price_adjustment?: number | null
          product_id?: string
          sku?: string | null
          stock_quantity?: number | null
          updated_at?: string | null
          variant_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_variants_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          category_id: string | null
          colors: string[] | null
          cost_price: number | null
          created_at: string | null
          current_price: number
          description: string | null
          discount_active: boolean | null
          gender: Database["public"]["Enums"]["gender"] | null
          has_free_shipping: boolean | null
          has_variants: boolean | null
          id: string
          is_active: boolean | null
          is_featured: boolean | null
          low_stock_threshold: number | null
          minimum_order_quantity: number | null
          name: string
          original_price: number | null
          payment_conditions: string | null
          rating_average: number | null
          rating_count: number | null
          search_vector: unknown
          show_on_marketplace: boolean | null
          sku_settings: Json | null
          stock_quantity: number | null
          store_id: string
          updated_at: string | null
          variant_attribute_types: Json | null
          variant_settings: Json | null
        }
        Insert: {
          category_id?: string | null
          colors?: string[] | null
          cost_price?: number | null
          created_at?: string | null
          current_price: number
          description?: string | null
          discount_active?: boolean | null
          gender?: Database["public"]["Enums"]["gender"] | null
          has_free_shipping?: boolean | null
          has_variants?: boolean | null
          id?: string
          is_active?: boolean | null
          is_featured?: boolean | null
          low_stock_threshold?: number | null
          minimum_order_quantity?: number | null
          name: string
          original_price?: number | null
          payment_conditions?: string | null
          rating_average?: number | null
          rating_count?: number | null
          search_vector?: unknown
          show_on_marketplace?: boolean | null
          sku_settings?: Json | null
          stock_quantity?: number | null
          store_id: string
          updated_at?: string | null
          variant_attribute_types?: Json | null
          variant_settings?: Json | null
        }
        Update: {
          category_id?: string | null
          colors?: string[] | null
          cost_price?: number | null
          created_at?: string | null
          current_price?: number
          description?: string | null
          discount_active?: boolean | null
          gender?: Database["public"]["Enums"]["gender"] | null
          has_free_shipping?: boolean | null
          has_variants?: boolean | null
          id?: string
          is_active?: boolean | null
          is_featured?: boolean | null
          low_stock_threshold?: number | null
          minimum_order_quantity?: number | null
          name?: string
          original_price?: number | null
          payment_conditions?: string | null
          rating_average?: number | null
          rating_count?: number | null
          search_vector?: unknown
          show_on_marketplace?: boolean | null
          sku_settings?: Json | null
          stock_quantity?: number | null
          store_id?: string
          updated_at?: string | null
          variant_attribute_types?: Json | null
          variant_settings?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "products_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "product_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores_public"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          address: string | null
          bio: string | null
          company: string | null
          created_at: string | null
          id: string
          phone: string | null
          updated_at: string | null
          website: string | null
        }
        Insert: {
          address?: string | null
          bio?: string | null
          company?: string | null
          created_at?: string | null
          id: string
          phone?: string | null
          updated_at?: string | null
          website?: string | null
        }
        Update: {
          address?: string | null
          bio?: string | null
          company?: string | null
          created_at?: string | null
          id?: string
          phone?: string | null
          updated_at?: string | null
          website?: string | null
        }
        Relationships: []
      }
      promotion_banners: {
        Row: {
          created_at: string | null
          destination_message: string | null
          destination_type: string
          destination_url: string | null
          end_date: string | null
          id: string
          image_url: string
          is_active: boolean | null
          mobile_image_url: string | null
          order_position: number | null
          start_date: string | null
          store_id: string
          title: string | null
        }
        Insert: {
          created_at?: string | null
          destination_message?: string | null
          destination_type?: string
          destination_url?: string | null
          end_date?: string | null
          id?: string
          image_url: string
          is_active?: boolean | null
          mobile_image_url?: string | null
          order_position?: number | null
          start_date?: string | null
          store_id: string
          title?: string | null
        }
        Update: {
          created_at?: string | null
          destination_message?: string | null
          destination_type?: string
          destination_url?: string | null
          end_date?: string | null
          id?: string
          image_url?: string
          is_active?: boolean | null
          mobile_image_url?: string | null
          order_position?: number | null
          start_date?: string | null
          store_id?: string
          title?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "promotion_banners_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "promotion_banners_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores_public"
            referencedColumns: ["id"]
          },
        ]
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string | null
          endpoint: string
          id: string
          p256dh: string
          store_id: string | null
          user_id: string
        }
        Insert: {
          auth: string
          created_at?: string | null
          endpoint: string
          id?: string
          p256dh: string
          store_id?: string | null
          user_id: string
        }
        Update: {
          auth?: string
          created_at?: string | null
          endpoint?: string
          id?: string
          p256dh?: string
          store_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "push_subscriptions_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "push_subscriptions_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores_public"
            referencedColumns: ["id"]
          },
        ]
      }
      rate_limit_buckets: {
        Row: {
          count: number
          key: string
          updated_at: string
          window_start: string
        }
        Insert: {
          count?: number
          key: string
          updated_at?: string
          window_start?: string
        }
        Update: {
          count?: number
          key?: string
          updated_at?: string
          window_start?: string
        }
        Relationships: []
      }
      search_history: {
        Row: {
          created_at: string | null
          id: string
          query: string
          result_count: number | null
          session_id: string | null
          user_id: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          query: string
          result_count?: number | null
          session_id?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          query?: string
          result_count?: number | null
          session_id?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      stock_reservations: {
        Row: {
          created_at: string | null
          expires_at: string
          id: string
          product_id: string | null
          quantity: number
          reserved_at: string
          session_id: string
          status: string
          store_id: string
          variant_id: string | null
        }
        Insert: {
          created_at?: string | null
          expires_at?: string
          id?: string
          product_id?: string | null
          quantity: number
          reserved_at?: string
          session_id: string
          status?: string
          store_id: string
          variant_id?: string | null
        }
        Update: {
          created_at?: string | null
          expires_at?: string
          id?: string
          product_id?: string | null
          quantity?: number
          reserved_at?: string
          session_id?: string
          status?: string
          store_id?: string
          variant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "stock_reservations_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_reservations_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_reservations_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_reservations_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      store_activity_logs: {
        Row: {
          action_type: string
          created_at: string | null
          details: Json | null
          id: string
          store_id: string
          target_id: string | null
          target_name: string | null
          target_type: string
          user_id: string
        }
        Insert: {
          action_type: string
          created_at?: string | null
          details?: Json | null
          id?: string
          store_id: string
          target_id?: string | null
          target_name?: string | null
          target_type: string
          user_id: string
        }
        Update: {
          action_type?: string
          created_at?: string | null
          details?: Json | null
          id?: string
          store_id?: string
          target_id?: string | null
          target_name?: string | null
          target_type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_activity_logs_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_activity_logs_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores_public"
            referencedColumns: ["id"]
          },
        ]
      }
      store_analytics: {
        Row: {
          created_at: string | null
          event_data: Json | null
          event_type: string
          id: string
          ip_address: unknown
          session_id: string | null
          store_id: string
          user_agent: string | null
        }
        Insert: {
          created_at?: string | null
          event_data?: Json | null
          event_type: string
          id?: string
          ip_address?: unknown
          session_id?: string | null
          store_id: string
          user_agent?: string | null
        }
        Update: {
          created_at?: string | null
          event_data?: Json | null
          event_type?: string
          id?: string
          ip_address?: unknown
          session_id?: string | null
          store_id?: string
          user_agent?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "store_analytics_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_analytics_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores_public"
            referencedColumns: ["id"]
          },
        ]
      }
      store_banners: {
        Row: {
          created_at: string | null
          id: string
          image_url: string
          link_url: string | null
          mobile_image_url: string | null
          order_position: number | null
          store_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          image_url: string
          link_url?: string | null
          mobile_image_url?: string | null
          order_position?: number | null
          store_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          image_url?: string
          link_url?: string | null
          mobile_image_url?: string | null
          order_position?: number | null
          store_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_banners_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_banners_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores_public"
            referencedColumns: ["id"]
          },
        ]
      }
      store_customers: {
        Row: {
          created_at: string
          customer_document: string | null
          customer_email: string | null
          customer_name: string
          customer_phone: string
          delivery_address: string | null
          delivery_zip_code: string | null
          first_order_at: string | null
          id: string
          last_order_at: string | null
          notes: string | null
          store_id: string
          tags: string[] | null
          total_orders: number
          total_spent: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          customer_document?: string | null
          customer_email?: string | null
          customer_name: string
          customer_phone: string
          delivery_address?: string | null
          delivery_zip_code?: string | null
          first_order_at?: string | null
          id?: string
          last_order_at?: string | null
          notes?: string | null
          store_id: string
          tags?: string[] | null
          total_orders?: number
          total_spent?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          customer_document?: string | null
          customer_email?: string | null
          customer_name?: string
          customer_phone?: string
          delivery_address?: string | null
          delivery_zip_code?: string | null
          first_order_at?: string | null
          id?: string
          last_order_at?: string | null
          notes?: string | null
          store_id?: string
          tags?: string[] | null
          total_orders?: number
          total_spent?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_customers_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_customers_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores_public"
            referencedColumns: ["id"]
          },
        ]
      }
      store_onboarding_progress: {
        Row: {
          checklist_dismissed: boolean | null
          created_at: string | null
          id: string
          steps_completed: Json | null
          store_id: string
          tour_completed: boolean | null
          updated_at: string | null
          wizard_completed: boolean | null
        }
        Insert: {
          checklist_dismissed?: boolean | null
          created_at?: string | null
          id?: string
          steps_completed?: Json | null
          store_id: string
          tour_completed?: boolean | null
          updated_at?: string | null
          wizard_completed?: boolean | null
        }
        Update: {
          checklist_dismissed?: boolean | null
          created_at?: string | null
          id?: string
          steps_completed?: Json | null
          store_id?: string
          tour_completed?: boolean | null
          updated_at?: string | null
          wizard_completed?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "store_onboarding_progress_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: true
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_onboarding_progress_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: true
            referencedRelation: "stores_public"
            referencedColumns: ["id"]
          },
        ]
      }
      store_reviews: {
        Row: {
          comment: string | null
          created_at: string | null
          customer_id: string
          id: string
          is_approved: boolean | null
          rating: number
          response_at: string | null
          store_id: string
          store_response: string | null
          updated_at: string | null
        }
        Insert: {
          comment?: string | null
          created_at?: string | null
          customer_id: string
          id?: string
          is_approved?: boolean | null
          rating: number
          response_at?: string | null
          store_id: string
          store_response?: string | null
          updated_at?: string | null
        }
        Update: {
          comment?: string | null
          created_at?: string | null
          customer_id?: string
          id?: string
          is_approved?: boolean | null
          rating?: number
          response_at?: string | null
          store_id?: string
          store_response?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "store_reviews_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_reviews_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_reviews_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores_public"
            referencedColumns: ["id"]
          },
        ]
      }
      store_slug_history: {
        Row: {
          created_at: string | null
          id: string
          old_slug: string
          store_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          old_slug: string
          store_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          old_slug?: string
          store_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_slug_history_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_slug_history_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores_public"
            referencedColumns: ["id"]
          },
        ]
      }
      store_subscriptions: {
        Row: {
          assigned_by: string | null
          created_at: string | null
          custom_limits: Json | null
          expires_at: string | null
          id: string
          plan_id: string
          started_at: string | null
          status: string | null
          store_id: string
          trial_ends_at: string | null
          updated_at: string | null
        }
        Insert: {
          assigned_by?: string | null
          created_at?: string | null
          custom_limits?: Json | null
          expires_at?: string | null
          id?: string
          plan_id: string
          started_at?: string | null
          status?: string | null
          store_id: string
          trial_ends_at?: string | null
          updated_at?: string | null
        }
        Update: {
          assigned_by?: string | null
          created_at?: string | null
          custom_limits?: Json | null
          expires_at?: string | null
          id?: string
          plan_id?: string
          started_at?: string | null
          status?: string | null
          store_id?: string
          trial_ends_at?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "store_subscriptions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "subscription_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_subscriptions_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: true
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_subscriptions_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: true
            referencedRelation: "stores_public"
            referencedColumns: ["id"]
          },
        ]
      }
      store_users: {
        Row: {
          created_at: string | null
          id: string
          invited_by: string | null
          role: string
          store_id: string
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          invited_by?: string | null
          role?: string
          store_id: string
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          invited_by?: string | null
          role?: string
          store_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_users_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_users_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores_public"
            referencedColumns: ["id"]
          },
        ]
      }
      stores: {
        Row: {
          about_mission: string | null
          about_values: string | null
          about_vision: string | null
          address: string | null
          blocked_at: string | null
          blocked_by: string | null
          blocked_reason: string | null
          business_hours: Json | null
          business_segment: string | null
          city: string | null
          cnpj: string | null
          complement: string | null
          contact_email: string | null
          created_at: string | null
          default_shipping_fee: number | null
          description: string | null
          enable_gender_filter: boolean | null
          facebook_pixel_id: string | null
          free_shipping_threshold: number | null
          google_tag_manager_id: string | null
          id: string
          is_blocked: boolean | null
          is_marketplace_visible: boolean | null
          latitude: number | null
          logo_url: string | null
          longitude: number | null
          minimum_order_enabled: boolean | null
          minimum_order_value: number | null
          name: string
          neighborhood: string | null
          payment_methods: Json | null
          phone: string | null
          pickup_enabled: boolean | null
          primary_color: string | null
          privacy_policy: string | null
          return_policy: string | null
          secondary_color: string | null
          shipping_calculation_method: string | null
          shipping_policy: string | null
          show_footer: boolean | null
          show_recently_viewed: boolean | null
          slug: string
          state: string | null
          store_rating_average: number | null
          store_rating_count: number | null
          street: string | null
          street_number: string | null
          updated_at: string | null
          user_id: string
          whatsapp: string
          youtube_url: string | null
          zip_code: string | null
        }
        Insert: {
          about_mission?: string | null
          about_values?: string | null
          about_vision?: string | null
          address?: string | null
          blocked_at?: string | null
          blocked_by?: string | null
          blocked_reason?: string | null
          business_hours?: Json | null
          business_segment?: string | null
          city?: string | null
          cnpj?: string | null
          complement?: string | null
          contact_email?: string | null
          created_at?: string | null
          default_shipping_fee?: number | null
          description?: string | null
          enable_gender_filter?: boolean | null
          facebook_pixel_id?: string | null
          free_shipping_threshold?: number | null
          google_tag_manager_id?: string | null
          id?: string
          is_blocked?: boolean | null
          is_marketplace_visible?: boolean | null
          latitude?: number | null
          logo_url?: string | null
          longitude?: number | null
          minimum_order_enabled?: boolean | null
          minimum_order_value?: number | null
          name: string
          neighborhood?: string | null
          payment_methods?: Json | null
          phone?: string | null
          pickup_enabled?: boolean | null
          primary_color?: string | null
          privacy_policy?: string | null
          return_policy?: string | null
          secondary_color?: string | null
          shipping_calculation_method?: string | null
          shipping_policy?: string | null
          show_footer?: boolean | null
          show_recently_viewed?: boolean | null
          slug: string
          state?: string | null
          store_rating_average?: number | null
          store_rating_count?: number | null
          street?: string | null
          street_number?: string | null
          updated_at?: string | null
          user_id: string
          whatsapp: string
          youtube_url?: string | null
          zip_code?: string | null
        }
        Update: {
          about_mission?: string | null
          about_values?: string | null
          about_vision?: string | null
          address?: string | null
          blocked_at?: string | null
          blocked_by?: string | null
          blocked_reason?: string | null
          business_hours?: Json | null
          business_segment?: string | null
          city?: string | null
          cnpj?: string | null
          complement?: string | null
          contact_email?: string | null
          created_at?: string | null
          default_shipping_fee?: number | null
          description?: string | null
          enable_gender_filter?: boolean | null
          facebook_pixel_id?: string | null
          free_shipping_threshold?: number | null
          google_tag_manager_id?: string | null
          id?: string
          is_blocked?: boolean | null
          is_marketplace_visible?: boolean | null
          latitude?: number | null
          logo_url?: string | null
          longitude?: number | null
          minimum_order_enabled?: boolean | null
          minimum_order_value?: number | null
          name?: string
          neighborhood?: string | null
          payment_methods?: Json | null
          phone?: string | null
          pickup_enabled?: boolean | null
          primary_color?: string | null
          privacy_policy?: string | null
          return_policy?: string | null
          secondary_color?: string | null
          shipping_calculation_method?: string | null
          shipping_policy?: string | null
          show_footer?: boolean | null
          show_recently_viewed?: boolean | null
          slug?: string
          state?: string | null
          store_rating_average?: number | null
          store_rating_count?: number | null
          street?: string | null
          street_number?: string | null
          updated_at?: string | null
          user_id?: string
          whatsapp?: string
          youtube_url?: string | null
          zip_code?: string | null
        }
        Relationships: []
      }
      subscription_history: {
        Row: {
          changed_by: string
          created_at: string | null
          id: string
          new_plan_id: string | null
          old_plan_id: string | null
          reason: string | null
          store_id: string
          user_id: string | null
        }
        Insert: {
          changed_by: string
          created_at?: string | null
          id?: string
          new_plan_id?: string | null
          old_plan_id?: string | null
          reason?: string | null
          store_id: string
          user_id?: string | null
        }
        Update: {
          changed_by?: string
          created_at?: string | null
          id?: string
          new_plan_id?: string | null
          old_plan_id?: string | null
          reason?: string | null
          store_id?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "subscription_history_new_plan_id_fkey"
            columns: ["new_plan_id"]
            isOneToOne: false
            referencedRelation: "subscription_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscription_history_old_plan_id_fkey"
            columns: ["old_plan_id"]
            isOneToOne: false
            referencedRelation: "subscription_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscription_history_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscription_history_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores_public"
            referencedColumns: ["id"]
          },
        ]
      }
      subscription_plans: {
        Row: {
          created_at: string | null
          description: string | null
          display_order: number | null
          features: Json | null
          id: string
          is_active: boolean | null
          is_default: boolean | null
          max_banners: number | null
          max_categories: number | null
          max_coupons: number | null
          max_images_per_product: number | null
          max_products: number | null
          name: string
          price_monthly: number | null
          price_yearly: number | null
          slug: string
          trial_days: number | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          display_order?: number | null
          features?: Json | null
          id?: string
          is_active?: boolean | null
          is_default?: boolean | null
          max_banners?: number | null
          max_categories?: number | null
          max_coupons?: number | null
          max_images_per_product?: number | null
          max_products?: number | null
          name: string
          price_monthly?: number | null
          price_yearly?: number | null
          slug: string
          trial_days?: number | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          display_order?: number | null
          features?: Json | null
          id?: string
          is_active?: boolean | null
          is_default?: boolean | null
          max_banners?: number | null
          max_categories?: number | null
          max_coupons?: number | null
          max_images_per_product?: number | null
          max_products?: number | null
          name?: string
          price_monthly?: number | null
          price_yearly?: number | null
          slug?: string
          trial_days?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      system_alerts: {
        Row: {
          alert_type: string
          created_at: string | null
          id: string
          is_read: boolean | null
          is_resolved: boolean | null
          message: string | null
          metadata: Json | null
          resolved_at: string | null
          resolved_by: string | null
          severity: string | null
          title: string
        }
        Insert: {
          alert_type: string
          created_at?: string | null
          id?: string
          is_read?: boolean | null
          is_resolved?: boolean | null
          message?: string | null
          metadata?: Json | null
          resolved_at?: string | null
          resolved_by?: string | null
          severity?: string | null
          title: string
        }
        Update: {
          alert_type?: string
          created_at?: string | null
          id?: string
          is_read?: boolean | null
          is_resolved?: boolean | null
          message?: string | null
          metadata?: Json | null
          resolved_at?: string | null
          resolved_by?: string | null
          severity?: string | null
          title?: string
        }
        Relationships: []
      }
      system_health_logs: {
        Row: {
          check_type: string
          created_at: string | null
          error_message: string | null
          id: string
          metadata: Json | null
          response_time_ms: number | null
          status: string
        }
        Insert: {
          check_type: string
          created_at?: string | null
          error_message?: string | null
          id?: string
          metadata?: Json | null
          response_time_ms?: number | null
          status: string
        }
        Update: {
          check_type?: string
          created_at?: string | null
          error_message?: string | null
          id?: string
          metadata?: Json | null
          response_time_ms?: number | null
          status?: string
        }
        Relationships: []
      }
      user_notifications: {
        Row: {
          created_at: string | null
          expires_at: string | null
          id: string
          image_url: string | null
          is_push_sent: boolean | null
          is_read: boolean | null
          link_url: string | null
          message: string
          metadata: Json | null
          title: string
          type: string
          user_id: string
        }
        Insert: {
          created_at?: string | null
          expires_at?: string | null
          id?: string
          image_url?: string | null
          is_push_sent?: boolean | null
          is_read?: boolean | null
          link_url?: string | null
          message: string
          metadata?: Json | null
          title: string
          type: string
          user_id: string
        }
        Update: {
          created_at?: string | null
          expires_at?: string | null
          id?: string
          image_url?: string | null
          is_push_sent?: boolean | null
          is_read?: boolean | null
          link_url?: string | null
          message?: string
          metadata?: Json | null
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string | null
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      user_subscriptions: {
        Row: {
          assigned_by: string | null
          created_at: string | null
          custom_limits: Json | null
          expires_at: string | null
          id: string
          plan_id: string
          started_at: string | null
          status: string | null
          trial_ends_at: string | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          assigned_by?: string | null
          created_at?: string | null
          custom_limits?: Json | null
          expires_at?: string | null
          id?: string
          plan_id: string
          started_at?: string | null
          status?: string | null
          trial_ends_at?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          assigned_by?: string | null
          created_at?: string | null
          custom_limits?: Json | null
          expires_at?: string | null
          id?: string
          plan_id?: string
          started_at?: string | null
          status?: string | null
          trial_ends_at?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_subscriptions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "subscription_plans"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      marketplace_listings_public: {
        Row: {
          banner_url: string | null
          business_segment: string | null
          city: string | null
          created_at: string | null
          description: string | null
          id: string | null
          is_published: boolean | null
          listing_type: string | null
          logo_url: string | null
          name: string | null
          neighborhood: string | null
          slug: string | null
          state: string | null
          store_id: string | null
          store_rating_average: number | null
          store_rating_count: number | null
          whatsapp: string | null
        }
        Insert: {
          banner_url?: string | null
          business_segment?: string | null
          city?: string | null
          created_at?: string | null
          description?: string | null
          id?: string | null
          is_published?: boolean | null
          listing_type?: never
          logo_url?: string | null
          name?: string | null
          neighborhood?: string | null
          slug?: string | null
          state?: string | null
          store_id?: string | null
          store_rating_average?: number | null
          store_rating_count?: number | null
          whatsapp?: string | null
        }
        Update: {
          banner_url?: string | null
          business_segment?: string | null
          city?: string | null
          created_at?: string | null
          description?: string | null
          id?: string | null
          is_published?: boolean | null
          listing_type?: never
          logo_url?: string | null
          name?: string | null
          neighborhood?: string | null
          slug?: string | null
          state?: string | null
          store_id?: string | null
          store_rating_average?: number | null
          store_rating_count?: number | null
          whatsapp?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "marketplace_business_profiles_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketplace_business_profiles_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores_public"
            referencedColumns: ["id"]
          },
        ]
      }
      marketplace_synced_coupons: {
        Row: {
          code: string | null
          coupon_id: string | null
          created_at: string | null
          description: string | null
          discount_type: string | null
          discount_value: number | null
          end_date: string | null
          id: string | null
          is_active: boolean | null
          is_synced: boolean | null
          max_uses: number | null
          min_order_value: number | null
          profile_id: string | null
          start_date: string | null
          used_count: number | null
        }
        Insert: {
          code?: string | null
          coupon_id?: string | null
          created_at?: string | null
          description?: string | null
          discount_type?: string | null
          discount_value?: number | null
          end_date?: string | null
          id?: string | null
          is_active?: boolean | null
          is_synced?: never
          max_uses?: number | null
          min_order_value?: number | null
          profile_id?: string | null
          start_date?: string | null
          used_count?: number | null
        }
        Update: {
          code?: string | null
          coupon_id?: string | null
          created_at?: string | null
          description?: string | null
          discount_type?: string | null
          discount_value?: number | null
          end_date?: string | null
          id?: string | null
          is_active?: boolean | null
          is_synced?: never
          max_uses?: number | null
          min_order_value?: number | null
          profile_id?: string | null
          start_date?: string | null
          used_count?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "marketplace_coupons_coupon_id_fkey"
            columns: ["coupon_id"]
            isOneToOne: true
            referencedRelation: "discount_coupons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketplace_coupons_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "marketplace_business_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "marketplace_coupons_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "marketplace_listings_public"
            referencedColumns: ["id"]
          },
        ]
      }
      marketplace_synced_items: {
        Row: {
          category: string | null
          created_at: string | null
          current_price: number | null
          description: string | null
          id: string | null
          images: Json | null
          is_active: boolean | null
          is_featured: boolean | null
          is_promotion: boolean | null
          is_synced: boolean | null
          item_type: string | null
          name: string | null
          order_position: number | null
          original_price: number | null
          product_id: string | null
          profile_id: string | null
          promotion_end_date: string | null
          promotion_start_date: string | null
          tags: string[] | null
          updated_at: string | null
        }
        Relationships: []
      }
      product_favorites_count: {
        Row: {
          favorites_count: number | null
          product_id: string | null
        }
        Relationships: [
          {
            foreignKeyName: "customer_favorites_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_reviews_public: {
        Row: {
          comment: string | null
          created_at: string | null
          customer_name: string | null
          id: string | null
          is_approved: boolean | null
          is_verified_purchase: boolean | null
          product_id: string | null
          rating: number | null
          response_at: string | null
          store_response: string | null
        }
        Insert: {
          comment?: string | null
          created_at?: string | null
          customer_name?: never
          id?: string | null
          is_approved?: boolean | null
          is_verified_purchase?: boolean | null
          product_id?: string | null
          rating?: number | null
          response_at?: string | null
          store_response?: string | null
        }
        Update: {
          comment?: string | null
          created_at?: string | null
          customer_name?: never
          id?: string | null
          is_approved?: boolean | null
          is_verified_purchase?: boolean | null
          product_id?: string | null
          rating?: number | null
          response_at?: string | null
          store_response?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "product_reviews_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      store_reviews_public: {
        Row: {
          comment: string | null
          created_at: string | null
          customer_name: string | null
          id: string | null
          is_approved: boolean | null
          rating: number | null
          response_at: string | null
          store_id: string | null
          store_response: string | null
        }
        Insert: {
          comment?: string | null
          created_at?: string | null
          customer_name?: never
          id?: string | null
          is_approved?: boolean | null
          rating?: number | null
          response_at?: string | null
          store_id?: string | null
          store_response?: string | null
        }
        Update: {
          comment?: string | null
          created_at?: string | null
          customer_name?: never
          id?: string | null
          is_approved?: boolean | null
          rating?: number | null
          response_at?: string | null
          store_id?: string | null
          store_response?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "store_reviews_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_reviews_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores_public"
            referencedColumns: ["id"]
          },
        ]
      }
      stores_public: {
        Row: {
          address: string | null
          business_hours: Json | null
          business_segment: string | null
          city: string | null
          cnpj: string | null
          contact_email: string | null
          created_at: string | null
          default_shipping_fee: number | null
          description: string | null
          enable_gender_filter: boolean | null
          facebook_pixel_id: string | null
          free_shipping_threshold: number | null
          google_tag_manager_id: string | null
          id: string | null
          is_blocked: boolean | null
          is_marketplace_visible: boolean | null
          logo_url: string | null
          minimum_order_enabled: boolean | null
          minimum_order_value: number | null
          name: string | null
          payment_methods: Json | null
          phone: string | null
          pickup_enabled: boolean | null
          primary_color: string | null
          secondary_color: string | null
          show_footer: boolean | null
          show_recently_viewed: boolean | null
          slug: string | null
          state: string | null
          store_rating_average: number | null
          store_rating_count: number | null
          updated_at: string | null
          whatsapp: string | null
          youtube_url: string | null
        }
        Insert: {
          address?: string | null
          business_hours?: Json | null
          business_segment?: string | null
          city?: string | null
          cnpj?: string | null
          contact_email?: string | null
          created_at?: string | null
          default_shipping_fee?: number | null
          description?: string | null
          enable_gender_filter?: boolean | null
          facebook_pixel_id?: string | null
          free_shipping_threshold?: number | null
          google_tag_manager_id?: string | null
          id?: string | null
          is_blocked?: boolean | null
          is_marketplace_visible?: boolean | null
          logo_url?: string | null
          minimum_order_enabled?: boolean | null
          minimum_order_value?: number | null
          name?: string | null
          payment_methods?: Json | null
          phone?: string | null
          pickup_enabled?: boolean | null
          primary_color?: string | null
          secondary_color?: string | null
          show_footer?: boolean | null
          show_recently_viewed?: boolean | null
          slug?: string | null
          state?: string | null
          store_rating_average?: number | null
          store_rating_count?: number | null
          updated_at?: string | null
          whatsapp?: string | null
          youtube_url?: string | null
        }
        Update: {
          address?: string | null
          business_hours?: Json | null
          business_segment?: string | null
          city?: string | null
          cnpj?: string | null
          contact_email?: string | null
          created_at?: string | null
          default_shipping_fee?: number | null
          description?: string | null
          enable_gender_filter?: boolean | null
          facebook_pixel_id?: string | null
          free_shipping_threshold?: number | null
          google_tag_manager_id?: string | null
          id?: string | null
          is_blocked?: boolean | null
          is_marketplace_visible?: boolean | null
          logo_url?: string | null
          minimum_order_enabled?: boolean | null
          minimum_order_value?: number | null
          name?: string | null
          payment_methods?: Json | null
          phone?: string | null
          pickup_enabled?: boolean | null
          primary_color?: string | null
          secondary_color?: string | null
          show_footer?: boolean | null
          show_recently_viewed?: boolean | null
          slug?: string | null
          state?: string | null
          store_rating_average?: number | null
          store_rating_count?: number | null
          updated_at?: string | null
          whatsapp?: string | null
          youtube_url?: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      calculate_distance_km: {
        Args: { lat1: number; lat2: number; lng1: number; lng2: number }
        Returns: number
      }
      check_customer_coupon_usage: {
        Args: {
          p_coupon_code: string
          p_customer_document?: string
          p_customer_email?: string
          p_customer_id?: string
          p_store_id: string
        }
        Returns: Json
      }
      check_rate_limit: {
        Args: { _key: string; _max: number; _window_seconds: number }
        Returns: boolean
      }
      cleanup_expired_reservations: { Args: never; Returns: number }
      cleanup_old_abandoned_carts: { Args: never; Returns: number }
      cleanup_rate_limit_buckets: { Args: never; Returns: undefined }
      complete_stock_reservation: {
        Args: { p_session_id: string; p_store_id: string }
        Returns: boolean
      }
      create_order: {
        Args: {
          p_coupon_code: string
          p_customer_document: string
          p_customer_name: string
          p_customer_phone: string
          p_customer_type: Database["public"]["Enums"]["customer_type"]
          p_delivery_address: string
          p_delivery_option: Database["public"]["Enums"]["delivery_option"]
          p_delivery_zip_code: string
          p_discount_amount: number
          p_items: Json
          p_payment_discount?: number
          p_payment_method?: string
          p_session_id?: string
          p_shipping_fee: number
          p_store_id: string
          p_subtotal: number
          p_total_amount: number
        }
        Returns: {
          order_id: string
          order_number: string
        }[]
      }
      expire_old_abandoned_carts: {
        Args: { days_threshold?: number }
        Returns: number
      }
      generate_city_slug: { Args: { city_name: string }; Returns: string }
      generate_marketplace_slug: {
        Args: { business_name: string }
        Returns: string
      }
      generate_order_number: { Args: never; Returns: string }
      get_customer_display_name: { Args: { _id: string }; Returns: string }
      get_marketplace_subcategory_ids: {
        Args: { category_id: string }
        Returns: {
          id: string
        }[]
      }
      get_subcategory_ids: {
        Args: { category_id: string }
        Returns: {
          id: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_store_blocked: { Args: { _store_id: string }; Returns: boolean }
      owns_active_store: { Args: { _store_id: string }; Returns: boolean }
      release_stock_reservation: {
        Args: { p_session_id: string; p_store_id?: string }
        Returns: boolean
      }
      reserve_stock: {
        Args: {
          p_items: Json
          p_reservation_minutes?: number
          p_session_id: string
          p_store_id: string
        }
        Returns: {
          message: string
          reservation_id: string
          success: boolean
        }[]
      }
      search_marketplace:
        | {
            Args: {
              category_filter?: string
              city_filter?: string
              max_price?: number
              min_price?: number
              min_rating?: number
              result_limit?: number
              result_offset?: number
              search_query: string
            }
            Returns: {
              category_name: string
              city: string
              description: string
              id: string
              image_url: string
              name: string
              original_price: number
              price: number
              rating: number
              relevance: number
              result_type: string
              store_id: string
              store_name: string
              store_slug: string
            }[]
          }
        | {
            Args: {
              category_filter?: string
              city_filter?: string
              in_stock_only?: boolean
              max_price?: number
              min_price?: number
              min_rating?: number
              on_sale_only?: boolean
              result_limit?: number
              result_offset?: number
              search_query: string
              segment_filter?: string
            }
            Returns: {
              category_name: string
              city: string
              description: string
              id: string
              image_url: string
              name: string
              original_price: number
              price: number
              rating: number
              relevance: number
              result_type: string
              store_id: string
              store_name: string
              store_slug: string
            }[]
          }
    }
    Enums: {
      app_role: "admin" | "user" | "customer"
      customer_type: "individual" | "business"
      delivery_option: "delivery" | "pickup"
      discount_type: "fixed" | "percentage"
      gender: "unisex" | "male" | "female"
      order_status: "pending" | "converted" | "cancelled"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "user", "customer"],
      customer_type: ["individual", "business"],
      delivery_option: ["delivery", "pickup"],
      discount_type: ["fixed", "percentage"],
      gender: ["unisex", "male", "female"],
      order_status: ["pending", "converted", "cancelled"],
    },
  },
} as const
