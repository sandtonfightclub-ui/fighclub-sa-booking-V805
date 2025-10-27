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
      admin_users: {
        Row: {
          auth_user_id: string | null
          created_at: string | null
          email: string
          first_name: string | null
          id: string
          is_active: boolean | null
          is_support_agent: boolean | null
          last_login: string | null
          last_name: string | null
          location_id: string | null
          name: string
          role: string | null
          updated_at: string | null
        }
        Insert: {
          auth_user_id?: string | null
          created_at?: string | null
          email: string
          first_name?: string | null
          id?: string
          is_active?: boolean | null
          is_support_agent?: boolean | null
          last_login?: string | null
          last_name?: string | null
          location_id?: string | null
          name: string
          role?: string | null
          updated_at?: string | null
        }
        Update: {
          auth_user_id?: string | null
          created_at?: string | null
          email?: string
          first_name?: string | null
          id?: string
          is_active?: boolean | null
          is_support_agent?: boolean | null
          last_login?: string | null
          last_name?: string | null
          location_id?: string | null
          name?: string
          role?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      bookings: {
        Row: {
          booking_status: Database["public"]["Enums"]["booking_status"] | null
          created_at: string | null
          duo_partner_id: string | null
          id: string
          member_id: string
          session_id: string
          updated_at: string | null
        }
        Insert: {
          booking_status?: Database["public"]["Enums"]["booking_status"] | null
          created_at?: string | null
          duo_partner_id?: string | null
          id?: string
          member_id: string
          session_id: string
          updated_at?: string | null
        }
        Update: {
          booking_status?: Database["public"]["Enums"]["booking_status"] | null
          created_at?: string | null
          duo_partner_id?: string | null
          id?: string
          member_id?: string
          session_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bookings_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      bulk_email_campaigns: {
        Row: {
          body: string
          created_at: string | null
          created_by: string | null
          id: string
          name: string
          scheduled_at: string | null
          sent_at: string | null
          status: string | null
          subject: string
          target_audience: Json | null
          updated_at: string | null
        }
        Insert: {
          body: string
          created_at?: string | null
          created_by?: string | null
          id?: string
          name: string
          scheduled_at?: string | null
          sent_at?: string | null
          status?: string | null
          subject: string
          target_audience?: Json | null
          updated_at?: string | null
        }
        Update: {
          body?: string
          created_at?: string | null
          created_by?: string | null
          id?: string
          name?: string
          scheduled_at?: string | null
          sent_at?: string | null
          status?: string | null
          subject?: string
          target_audience?: Json | null
          updated_at?: string | null
        }
        Relationships: []
      }
      chat_messages: {
        Row: {
          conversation_id: string
          created_at: string | null
          id: string
          message: string
          read_by_member: boolean | null
          read_by_staff: boolean | null
          sender_id: string | null
          sender_name: string | null
          sender_type: string
        }
        Insert: {
          conversation_id: string
          created_at?: string | null
          id?: string
          message: string
          read_by_member?: boolean | null
          read_by_staff?: boolean | null
          sender_id?: string | null
          sender_name?: string | null
          sender_type: string
        }
        Update: {
          conversation_id?: string
          created_at?: string | null
          id?: string
          message?: string
          read_by_member?: boolean | null
          read_by_staff?: boolean | null
          sender_id?: string | null
          sender_name?: string | null
          sender_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "chat_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_sessions: {
        Row: {
          closed_at: string | null
          created_at: string
          id: string
          last_message_at: string | null
          member_email: string | null
          member_id: string | null
          member_name: string | null
          sender_email: string | null
          sender_name: string | null
          staff_id: string | null
          started_at: string
          status: string
        }
        Insert: {
          closed_at?: string | null
          created_at?: string
          id?: string
          last_message_at?: string | null
          member_email?: string | null
          member_id?: string | null
          member_name?: string | null
          sender_email?: string | null
          sender_name?: string | null
          staff_id?: string | null
          started_at?: string
          status?: string
        }
        Update: {
          closed_at?: string | null
          created_at?: string
          id?: string
          last_message_at?: string | null
          member_email?: string | null
          member_id?: string | null
          member_name?: string | null
          sender_email?: string | null
          sender_name?: string | null
          staff_id?: string | null
          started_at?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_sessions_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_sessions_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff_users"
            referencedColumns: ["id"]
          },
        ]
      }
      dobilling_batches: {
        Row: {
          actual_submission_date: string | null
          batch_name: string | null
          batch_token: string | null
          created_at: string | null
          created_by: string | null
          dobilling_batch_id: string | null
          dobilling_gateway_token: string | null
          due_date: string
          failure_reason: string | null
          failure_type: string | null
          id: string
          notes: string | null
          processing_date: string
          status: string | null
          submit_date: string | null
          submitted_by: string | null
          total_amount: number | null
          total_transactions: number | null
          updated_at: string | null
          webhook_events: Json | null
        }
        Insert: {
          actual_submission_date?: string | null
          batch_name?: string | null
          batch_token?: string | null
          created_at?: string | null
          created_by?: string | null
          dobilling_batch_id?: string | null
          dobilling_gateway_token?: string | null
          due_date: string
          failure_reason?: string | null
          failure_type?: string | null
          id?: string
          notes?: string | null
          processing_date: string
          status?: string | null
          submit_date?: string | null
          submitted_by?: string | null
          total_amount?: number | null
          total_transactions?: number | null
          updated_at?: string | null
          webhook_events?: Json | null
        }
        Update: {
          actual_submission_date?: string | null
          batch_name?: string | null
          batch_token?: string | null
          created_at?: string | null
          created_by?: string | null
          dobilling_batch_id?: string | null
          dobilling_gateway_token?: string | null
          due_date?: string
          failure_reason?: string | null
          failure_type?: string | null
          id?: string
          notes?: string | null
          processing_date?: string
          status?: string | null
          submit_date?: string | null
          submitted_by?: string | null
          total_amount?: number | null
          total_transactions?: number | null
          updated_at?: string | null
          webhook_events?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "dobilling_batches_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "staff_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dobilling_batches_submitted_by_fkey"
            columns: ["submitted_by"]
            isOneToOne: false
            referencedRelation: "staff_users"
            referencedColumns: ["id"]
          },
        ]
      }
      dobilling_payment_methods: {
        Row: {
          account_holder_name: string
          account_number: string
          account_type: string
          bank_name: string
          branch_code: string
          created_at: string | null
          dobilling_payment_id: string | null
          id: string
          member_id: string
          preferred_debit_day: number | null
          status: string | null
          updated_at: string | null
        }
        Insert: {
          account_holder_name: string
          account_number: string
          account_type: string
          bank_name: string
          branch_code: string
          created_at?: string | null
          dobilling_payment_id?: string | null
          id?: string
          member_id: string
          preferred_debit_day?: number | null
          status?: string | null
          updated_at?: string | null
        }
        Update: {
          account_holder_name?: string
          account_number?: string
          account_type?: string
          bank_name?: string
          branch_code?: string
          created_at?: string | null
          dobilling_payment_id?: string | null
          id?: string
          member_id?: string
          preferred_debit_day?: number | null
          status?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "dobilling_payment_methods_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      dobilling_transactions: {
        Row: {
          amount: number
          batch_date: string | null
          batch_id: string | null
          created_at: string | null
          dobilling_batch_id: string | null
          dobilling_line_id: string | null
          dobilling_payment_method_id: string | null
          dobilling_transaction_id: string | null
          failure_reason: string | null
          failure_type: string | null
          fee_amount: number | null
          id: string
          invoice_id: string | null
          max_retries: number | null
          member_id: string
          next_retry_date: string | null
          notes: string | null
          process_date: string | null
          retry_count: number | null
          status: string
          total_amount: number | null
          transaction_date: string | null
          updated_at: string | null
          webhook_data: Json | null
        }
        Insert: {
          amount: number
          batch_date?: string | null
          batch_id?: string | null
          created_at?: string | null
          dobilling_batch_id?: string | null
          dobilling_line_id?: string | null
          dobilling_payment_method_id?: string | null
          dobilling_transaction_id?: string | null
          failure_reason?: string | null
          failure_type?: string | null
          fee_amount?: number | null
          id?: string
          invoice_id?: string | null
          max_retries?: number | null
          member_id: string
          next_retry_date?: string | null
          notes?: string | null
          process_date?: string | null
          retry_count?: number | null
          status?: string
          total_amount?: number | null
          transaction_date?: string | null
          updated_at?: string | null
          webhook_data?: Json | null
        }
        Update: {
          amount?: number
          batch_date?: string | null
          batch_id?: string | null
          created_at?: string | null
          dobilling_batch_id?: string | null
          dobilling_line_id?: string | null
          dobilling_payment_method_id?: string | null
          dobilling_transaction_id?: string | null
          failure_reason?: string | null
          failure_type?: string | null
          fee_amount?: number | null
          id?: string
          invoice_id?: string | null
          max_retries?: number | null
          member_id?: string
          next_retry_date?: string | null
          notes?: string | null
          process_date?: string | null
          retry_count?: number | null
          status?: string
          total_amount?: number | null
          transaction_date?: string | null
          updated_at?: string | null
          webhook_data?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "dobilling_transactions_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "dobilling_batches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dobilling_transactions_dobilling_payment_method_id_fkey"
            columns: ["dobilling_payment_method_id"]
            isOneToOne: false
            referencedRelation: "dobilling_payment_methods"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dobilling_transactions_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dobilling_transactions_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_dobilling_transactions_batch_id"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "dobilling_batches"
            referencedColumns: ["id"]
          },
        ]
      }
      email_logs: {
        Row: {
          body: string
          created_at: string | null
          error_message: string | null
          id: string
          recipient_email: string
          recipient_name: string | null
          sent_at: string | null
          status: string | null
          subject: string
          template_id: string | null
        }
        Insert: {
          body: string
          created_at?: string | null
          error_message?: string | null
          id?: string
          recipient_email: string
          recipient_name?: string | null
          sent_at?: string | null
          status?: string | null
          subject: string
          template_id?: string | null
        }
        Update: {
          body?: string
          created_at?: string | null
          error_message?: string | null
          id?: string
          recipient_email?: string
          recipient_name?: string | null
          sent_at?: string | null
          status?: string | null
          subject?: string
          template_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "email_logs_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "email_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      email_templates: {
        Row: {
          body: string
          created_at: string | null
          id: string
          is_active: boolean | null
          name: string
          subject: string
          updated_at: string | null
          variables: Json | null
        }
        Insert: {
          body: string
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          subject: string
          updated_at?: string | null
          variables?: Json | null
        }
        Update: {
          body?: string
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          subject?: string
          updated_at?: string | null
          variables?: Json | null
        }
        Relationships: []
      }
      fixed_schedules: {
        Row: {
          created_at: string | null
          day_of_week: number
          id: string
          is_active: boolean | null
          location_id: string | null
          max_capacity: number
          name: string
          session_type: string
          start_time: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          day_of_week: number
          id?: string
          is_active?: boolean | null
          location_id?: string | null
          max_capacity: number
          name: string
          session_type: string
          start_time: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          day_of_week?: number
          id?: string
          is_active?: boolean | null
          location_id?: string | null
          max_capacity?: number
          name?: string
          session_type?: string
          start_time?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fixed_schedules_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
        ]
      }
      friend_requests: {
        Row: {
          created_at: string
          id: string
          recipient_email: string
          recipient_id: string | null
          requester_id: string
          status: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          recipient_email: string
          recipient_id?: string | null
          requester_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          recipient_email?: string
          recipient_id?: string | null
          requester_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "friend_requests_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "friend_requests_requester_id_fkey"
            columns: ["requester_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      friendships: {
        Row: {
          created_at: string
          id: string
          member1_id: string
          member2_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          member1_id: string
          member2_id: string
        }
        Update: {
          created_at?: string
          id?: string
          member1_id?: string
          member2_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "friendships_member1_id_fkey"
            columns: ["member1_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "friendships_member2_id_fkey"
            columns: ["member2_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      gym_bookings: {
        Row: {
          attendance_time: string | null
          attended: boolean | null
          booked_by_staff_id: string | null
          booking_status:
            | Database["public"]["Enums"]["gym_booking_status"]
            | null
          charge_applied: number | null
          created_at: string | null
          duo_partner_id: string | null
          id: string
          member_id: string
          notes: string | null
          session_id: string
          updated_at: string | null
          was_allocated: boolean | null
        }
        Insert: {
          attendance_time?: string | null
          attended?: boolean | null
          booked_by_staff_id?: string | null
          booking_status?:
            | Database["public"]["Enums"]["gym_booking_status"]
            | null
          charge_applied?: number | null
          created_at?: string | null
          duo_partner_id?: string | null
          id?: string
          member_id: string
          notes?: string | null
          session_id: string
          updated_at?: string | null
          was_allocated?: boolean | null
        }
        Update: {
          attendance_time?: string | null
          attended?: boolean | null
          booked_by_staff_id?: string | null
          booking_status?:
            | Database["public"]["Enums"]["gym_booking_status"]
            | null
          charge_applied?: number | null
          created_at?: string | null
          duo_partner_id?: string | null
          id?: string
          member_id?: string
          notes?: string | null
          session_id?: string
          updated_at?: string | null
          was_allocated?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "gym_bookings_booked_by_staff_id_fkey"
            columns: ["booked_by_staff_id"]
            isOneToOne: false
            referencedRelation: "staff_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gym_bookings_duo_partner_id_fkey"
            columns: ["duo_partner_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gym_bookings_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gym_bookings_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "gym_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      gym_sessions: {
        Row: {
          branch_id: string
          created_at: string | null
          current_bookings: number | null
          description: string | null
          end_time: string
          id: string
          location_id: string | null
          max_capacity: number
          name: string | null
          session_date: string
          session_type: Database["public"]["Enums"]["gym_session_type"]
          start_time: string
          status: string | null
          trainer_id: string | null
          updated_at: string | null
        }
        Insert: {
          branch_id: string
          created_at?: string | null
          current_bookings?: number | null
          description?: string | null
          end_time: string
          id?: string
          location_id?: string | null
          max_capacity: number
          name?: string | null
          session_date: string
          session_type: Database["public"]["Enums"]["gym_session_type"]
          start_time: string
          status?: string | null
          trainer_id?: string | null
          updated_at?: string | null
        }
        Update: {
          branch_id?: string
          created_at?: string | null
          current_bookings?: number | null
          description?: string | null
          end_time?: string
          id?: string
          location_id?: string | null
          max_capacity?: number
          name?: string | null
          session_date?: string
          session_type?: Database["public"]["Enums"]["gym_session_type"]
          start_time?: string
          status?: string | null
          trainer_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "gym_sessions_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gym_sessions_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gym_sessions_trainer_id_fkey"
            columns: ["trainer_id"]
            isOneToOne: false
            referencedRelation: "staff_users"
            referencedColumns: ["id"]
          },
        ]
      }
      invoice_line_items: {
        Row: {
          amount: number
          created_at: string | null
          description: string
          id: string
          invoice_id: string
          quantity: number | null
          unit_price: number
        }
        Insert: {
          amount: number
          created_at?: string | null
          description: string
          id?: string
          invoice_id: string
          quantity?: number | null
          unit_price: number
        }
        Update: {
          amount?: number
          created_at?: string | null
          description?: string
          id?: string
          invoice_id?: string
          quantity?: number | null
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "invoice_line_items_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
        ]
      }
      invoices: {
        Row: {
          amount: number
          auto_charge_eligible: boolean | null
          billing_period_end: string | null
          billing_period_start: string | null
          created_at: string | null
          description: string | null
          dobilling_transaction_id: string | null
          due_date: string | null
          id: string
          invoice_date: string | null
          invoice_number: string | null
          member_id: string
          package_id: string | null
          payfast_payment_id: string | null
          payment_attempts: number | null
          payment_method_type: string | null
          status: string | null
          updated_at: string | null
        }
        Insert: {
          amount: number
          auto_charge_eligible?: boolean | null
          billing_period_end?: string | null
          billing_period_start?: string | null
          created_at?: string | null
          description?: string | null
          dobilling_transaction_id?: string | null
          due_date?: string | null
          id?: string
          invoice_date?: string | null
          invoice_number?: string | null
          member_id: string
          package_id?: string | null
          payfast_payment_id?: string | null
          payment_attempts?: number | null
          payment_method_type?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Update: {
          amount?: number
          auto_charge_eligible?: boolean | null
          billing_period_end?: string | null
          billing_period_start?: string | null
          created_at?: string | null
          description?: string | null
          dobilling_transaction_id?: string | null
          due_date?: string | null
          id?: string
          invoice_date?: string | null
          invoice_number?: string | null
          member_id?: string
          package_id?: string | null
          payfast_payment_id?: string | null
          payment_attempts?: number | null
          payment_method_type?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "invoices_dobilling_transaction_id_fkey"
            columns: ["dobilling_transaction_id"]
            isOneToOne: false
            referencedRelation: "dobilling_transactions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoices_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      locations: {
        Row: {
          address: string | null
          city: string | null
          created_at: string | null
          email: string | null
          id: string
          is_active: boolean | null
          name: string
          phone: string | null
          postal_code: string | null
          province: string | null
          updated_at: string | null
        }
        Insert: {
          address?: string | null
          city?: string | null
          created_at?: string | null
          email?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          phone?: string | null
          postal_code?: string | null
          province?: string | null
          updated_at?: string | null
        }
        Update: {
          address?: string | null
          city?: string | null
          created_at?: string | null
          email?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          phone?: string | null
          postal_code?: string | null
          province?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      member_benefit_allocations: {
        Row: {
          created_at: string | null
          group_classes_remaining: number | null
          id: string
          last_reset_date: string | null
          member_id: string
          one_on_one_remaining: number | null
          open_gym_remaining: number | null
          package_id: string | null
          run_club_remaining: number | null
          sparring_remaining: number | null
          two_on_one_remaining: number | null
          updated_at: string | null
          yoga_class_remaining: number | null
        }
        Insert: {
          created_at?: string | null
          group_classes_remaining?: number | null
          id?: string
          last_reset_date?: string | null
          member_id: string
          one_on_one_remaining?: number | null
          open_gym_remaining?: number | null
          package_id?: string | null
          run_club_remaining?: number | null
          sparring_remaining?: number | null
          two_on_one_remaining?: number | null
          updated_at?: string | null
          yoga_class_remaining?: number | null
        }
        Update: {
          created_at?: string | null
          group_classes_remaining?: number | null
          id?: string
          last_reset_date?: string | null
          member_id?: string
          one_on_one_remaining?: number | null
          open_gym_remaining?: number | null
          package_id?: string | null
          run_club_remaining?: number | null
          sparring_remaining?: number | null
          two_on_one_remaining?: number | null
          updated_at?: string | null
          yoga_class_remaining?: number | null
        }
        Relationships: []
      }
      member_benefit_usage: {
        Row: {
          billing_month: string
          created_at: string | null
          id: string
          member_id: string
          overusage_charge_group_classes: number | null
          overusage_charge_one_on_one: number | null
          overusage_charge_open_gym: number | null
          overusage_charge_two_on_one: number | null
          overused_group_classes: number | null
          overused_one_on_one_sessions: number | null
          overused_open_gym: number | null
          overused_two_on_one_sessions: number | null
          total_overusage_charge: number | null
          updated_at: string | null
          used_group_classes: number | null
          used_one_on_one_sessions: number | null
          used_open_gym: number | null
          used_run_club: number | null
          used_sparring: number | null
          used_two_on_one_sessions: number | null
          used_yoga: number | null
        }
        Insert: {
          billing_month: string
          created_at?: string | null
          id?: string
          member_id: string
          overusage_charge_group_classes?: number | null
          overusage_charge_one_on_one?: number | null
          overusage_charge_open_gym?: number | null
          overusage_charge_two_on_one?: number | null
          overused_group_classes?: number | null
          overused_one_on_one_sessions?: number | null
          overused_open_gym?: number | null
          overused_two_on_one_sessions?: number | null
          total_overusage_charge?: number | null
          updated_at?: string | null
          used_group_classes?: number | null
          used_one_on_one_sessions?: number | null
          used_open_gym?: number | null
          used_run_club?: number | null
          used_sparring?: number | null
          used_two_on_one_sessions?: number | null
          used_yoga?: number | null
        }
        Update: {
          billing_month?: string
          created_at?: string | null
          id?: string
          member_id?: string
          overusage_charge_group_classes?: number | null
          overusage_charge_one_on_one?: number | null
          overusage_charge_open_gym?: number | null
          overusage_charge_two_on_one?: number | null
          overused_group_classes?: number | null
          overused_one_on_one_sessions?: number | null
          overused_open_gym?: number | null
          overused_two_on_one_sessions?: number | null
          total_overusage_charge?: number | null
          updated_at?: string | null
          used_group_classes?: number | null
          used_one_on_one_sessions?: number | null
          used_open_gym?: number | null
          used_run_club?: number | null
          used_sparring?: number | null
          used_two_on_one_sessions?: number | null
          used_yoga?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "member_benefit_usage_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      member_registration_tokens: {
        Row: {
          created_at: string | null
          expires_at: string
          id: string
          member_id: string | null
          token: string
          used: boolean | null
        }
        Insert: {
          created_at?: string | null
          expires_at: string
          id?: string
          member_id?: string | null
          token: string
          used?: boolean | null
        }
        Update: {
          created_at?: string | null
          expires_at?: string
          id?: string
          member_id?: string | null
          token?: string
          used?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "member_registration_tokens_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      members: {
        Row: {
          address: string | null
          auto_renewal_type: string | null
          bank_account_number: string | null
          bank_account_type: string | null
          bank_branch: string | null
          bank_name: string | null
          booking_allowed: boolean | null
          branch: string | null
          cancellation_date: string | null
          card_last_four: string | null
          cardholder_name: string | null
          cell_phone: string | null
          chosen_debit_date: number | null
          city: string | null
          contract_end_date: string | null
          contract_start_date: string | null
          country: string | null
          created_at: string | null
          date_of_birth: string | null
          digital_signature: string | null
          email: string | null
          emergency_contact_name: string | null
          emergency_contact_phone: string | null
          first_billing_date: string | null
          first_name: string | null
          freeze_end_date: string | null
          freeze_start_date: string | null
          how_did_you_hear: string | null
          id: string
          id_passport_number: string | null
          is_passport_holder: boolean | null
          last_billing_date: string | null
          last_name: string | null
          medical_aid_name: string | null
          medical_aid_number: string | null
          member_id: string | null
          membership_status: string | null
          package_id: string | null
          parent_guardian_email: string | null
          parent_guardian_first_name: string | null
          parent_guardian_id_number: string | null
          parent_guardian_last_name: string | null
          parent_guardian_phone: string | null
          parent_guardian_relationship: string | null
          partner_date_of_birth: string | null
          partner_email: string | null
          partner_first_name: string | null
          partner_id_passport_number: string | null
          partner_last_name: string | null
          partner_of: string | null
          partner_phone: string | null
          payfast_subscription_id: string | null
          payment_method: string | null
          payment_method_verified: boolean | null
          phone: string | null
          physical_address: string | null
          postal_address: string | null
          postal_code: string | null
          status: string | null
          terms_accepted: boolean | null
          terms_accepted_date: string | null
          updated_at: string | null
          user_id: string | null
          wc_upgrade_active: boolean | null
          wordpress_roles: string[] | null
          wordpress_user_id: number | null
          world_champ_upgrade: boolean | null
        }
        Insert: {
          address?: string | null
          auto_renewal_type?: string | null
          bank_account_number?: string | null
          bank_account_type?: string | null
          bank_branch?: string | null
          bank_name?: string | null
          booking_allowed?: boolean | null
          branch?: string | null
          cancellation_date?: string | null
          card_last_four?: string | null
          cardholder_name?: string | null
          cell_phone?: string | null
          chosen_debit_date?: number | null
          city?: string | null
          contract_end_date?: string | null
          contract_start_date?: string | null
          country?: string | null
          created_at?: string | null
          date_of_birth?: string | null
          digital_signature?: string | null
          email?: string | null
          emergency_contact_name?: string | null
          emergency_contact_phone?: string | null
          first_billing_date?: string | null
          first_name?: string | null
          freeze_end_date?: string | null
          freeze_start_date?: string | null
          how_did_you_hear?: string | null
          id?: string
          id_passport_number?: string | null
          is_passport_holder?: boolean | null
          last_billing_date?: string | null
          last_name?: string | null
          medical_aid_name?: string | null
          medical_aid_number?: string | null
          member_id?: string | null
          membership_status?: string | null
          package_id?: string | null
          parent_guardian_email?: string | null
          parent_guardian_first_name?: string | null
          parent_guardian_id_number?: string | null
          parent_guardian_last_name?: string | null
          parent_guardian_phone?: string | null
          parent_guardian_relationship?: string | null
          partner_date_of_birth?: string | null
          partner_email?: string | null
          partner_first_name?: string | null
          partner_id_passport_number?: string | null
          partner_last_name?: string | null
          partner_of?: string | null
          partner_phone?: string | null
          payfast_subscription_id?: string | null
          payment_method?: string | null
          payment_method_verified?: boolean | null
          phone?: string | null
          physical_address?: string | null
          postal_address?: string | null
          postal_code?: string | null
          status?: string | null
          terms_accepted?: boolean | null
          terms_accepted_date?: string | null
          updated_at?: string | null
          user_id?: string | null
          wc_upgrade_active?: boolean | null
          wordpress_roles?: string[] | null
          wordpress_user_id?: number | null
          world_champ_upgrade?: boolean | null
        }
        Update: {
          address?: string | null
          auto_renewal_type?: string | null
          bank_account_number?: string | null
          bank_account_type?: string | null
          bank_branch?: string | null
          bank_name?: string | null
          booking_allowed?: boolean | null
          branch?: string | null
          cancellation_date?: string | null
          card_last_four?: string | null
          cardholder_name?: string | null
          cell_phone?: string | null
          chosen_debit_date?: number | null
          city?: string | null
          contract_end_date?: string | null
          contract_start_date?: string | null
          country?: string | null
          created_at?: string | null
          date_of_birth?: string | null
          digital_signature?: string | null
          email?: string | null
          emergency_contact_name?: string | null
          emergency_contact_phone?: string | null
          first_billing_date?: string | null
          first_name?: string | null
          freeze_end_date?: string | null
          freeze_start_date?: string | null
          how_did_you_hear?: string | null
          id?: string
          id_passport_number?: string | null
          is_passport_holder?: boolean | null
          last_billing_date?: string | null
          last_name?: string | null
          medical_aid_name?: string | null
          medical_aid_number?: string | null
          member_id?: string | null
          membership_status?: string | null
          package_id?: string | null
          parent_guardian_email?: string | null
          parent_guardian_first_name?: string | null
          parent_guardian_id_number?: string | null
          parent_guardian_last_name?: string | null
          parent_guardian_phone?: string | null
          parent_guardian_relationship?: string | null
          partner_date_of_birth?: string | null
          partner_email?: string | null
          partner_first_name?: string | null
          partner_id_passport_number?: string | null
          partner_last_name?: string | null
          partner_of?: string | null
          partner_phone?: string | null
          payfast_subscription_id?: string | null
          payment_method?: string | null
          payment_method_verified?: boolean | null
          phone?: string | null
          physical_address?: string | null
          postal_address?: string | null
          postal_code?: string | null
          status?: string | null
          terms_accepted?: boolean | null
          terms_accepted_date?: string | null
          updated_at?: string | null
          user_id?: string | null
          wc_upgrade_active?: boolean | null
          wordpress_roles?: string[] | null
          wordpress_user_id?: number | null
          world_champ_upgrade?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "members_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "packages"
            referencedColumns: ["id"]
          },
        ]
      }
      off_days: {
        Row: {
          created_at: string | null
          created_by: string | null
          id: string
          off_date: string
          reason: string | null
        }
        Insert: {
          created_at?: string | null
          created_by?: string | null
          id?: string
          off_date: string
          reason?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          id?: string
          off_date?: string
          reason?: string | null
        }
        Relationships: []
      }
      package_benefits: {
        Row: {
          allocation_count: number
          created_at: string | null
          description: string | null
          id: string
          package_id: string
          session_type: string
          updated_at: string | null
        }
        Insert: {
          allocation_count?: number
          created_at?: string | null
          description?: string | null
          id?: string
          package_id: string
          session_type: string
          updated_at?: string | null
        }
        Update: {
          allocation_count?: number
          created_at?: string | null
          description?: string | null
          id?: string
          package_id?: string
          session_type?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      package_change_history: {
        Row: {
          change_date: string
          created_at: string | null
          created_by: string | null
          id: string
          member_id: string | null
          new_package_id: string | null
          old_package_id: string | null
          reason: string | null
        }
        Insert: {
          change_date: string
          created_at?: string | null
          created_by?: string | null
          id?: string
          member_id?: string | null
          new_package_id?: string | null
          old_package_id?: string | null
          reason?: string | null
        }
        Update: {
          change_date?: string
          created_at?: string | null
          created_by?: string | null
          id?: string
          member_id?: string | null
          new_package_id?: string | null
          old_package_id?: string | null
          reason?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "package_change_history_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "package_change_history_new_package_id_fkey"
            columns: ["new_package_id"]
            isOneToOne: false
            referencedRelation: "packages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "package_change_history_old_package_id_fkey"
            columns: ["old_package_id"]
            isOneToOne: false
            referencedRelation: "packages"
            referencedColumns: ["id"]
          },
        ]
      }
      packages: {
        Row: {
          benefit_group_classes: number | null
          benefit_one_on_one_sessions: number | null
          benefit_open_gym: number | null
          benefit_run_club: number | null
          benefit_sparring: number | null
          benefit_two_on_one_sessions: number | null
          benefit_yoga: number | null
          billing_frequency: string
          commitment_period: number | null
          created_at: string | null
          description: string | null
          display_order: number | null
          duration_months: number | null
          features: Json | null
          id: string
          is_active: boolean | null
          name: string
          overcharge_1_on_1: number | null
          overcharge_2_on_1: number | null
          overcharge_group_classes: number | null
          overcharge_open_gym: number | null
          overcharge_rate: number | null
          overcharge_run_club: number | null
          overcharge_sparring: number | null
          overcharge_yoga: number | null
          overusage_price: number | null
          package_category: string | null
          package_type: string | null
          position: number | null
          price: number
          session_allocation: number | null
          sessions_per_week: number | null
          type: string | null
          updated_at: string | null
        }
        Insert: {
          benefit_group_classes?: number | null
          benefit_one_on_one_sessions?: number | null
          benefit_open_gym?: number | null
          benefit_run_club?: number | null
          benefit_sparring?: number | null
          benefit_two_on_one_sessions?: number | null
          benefit_yoga?: number | null
          billing_frequency: string
          commitment_period?: number | null
          created_at?: string | null
          description?: string | null
          display_order?: number | null
          duration_months?: number | null
          features?: Json | null
          id?: string
          is_active?: boolean | null
          name: string
          overcharge_1_on_1?: number | null
          overcharge_2_on_1?: number | null
          overcharge_group_classes?: number | null
          overcharge_open_gym?: number | null
          overcharge_rate?: number | null
          overcharge_run_club?: number | null
          overcharge_sparring?: number | null
          overcharge_yoga?: number | null
          overusage_price?: number | null
          package_category?: string | null
          package_type?: string | null
          position?: number | null
          price: number
          session_allocation?: number | null
          sessions_per_week?: number | null
          type?: string | null
          updated_at?: string | null
        }
        Update: {
          benefit_group_classes?: number | null
          benefit_one_on_one_sessions?: number | null
          benefit_open_gym?: number | null
          benefit_run_club?: number | null
          benefit_sparring?: number | null
          benefit_two_on_one_sessions?: number | null
          benefit_yoga?: number | null
          billing_frequency?: string
          commitment_period?: number | null
          created_at?: string | null
          description?: string | null
          display_order?: number | null
          duration_months?: number | null
          features?: Json | null
          id?: string
          is_active?: boolean | null
          name?: string
          overcharge_1_on_1?: number | null
          overcharge_2_on_1?: number | null
          overcharge_group_classes?: number | null
          overcharge_open_gym?: number | null
          overcharge_rate?: number | null
          overcharge_run_club?: number | null
          overcharge_sparring?: number | null
          overcharge_yoga?: number | null
          overusage_price?: number | null
          package_category?: string | null
          package_type?: string | null
          position?: number | null
          price?: number
          session_allocation?: number | null
          sessions_per_week?: number | null
          type?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      payfast_transactions: {
        Row: {
          amount: number
          created_at: string | null
          error_message: string | null
          id: string
          invoice_id: string | null
          member_id: string | null
          payfast_response: Json | null
          payfast_subscription_id: string | null
          payment_id: string | null
          registration_data: Json | null
          status: string
          transaction_type: string
          updated_at: string | null
        }
        Insert: {
          amount: number
          created_at?: string | null
          error_message?: string | null
          id?: string
          invoice_id?: string | null
          member_id?: string | null
          payfast_response?: Json | null
          payfast_subscription_id?: string | null
          payment_id?: string | null
          registration_data?: Json | null
          status: string
          transaction_type: string
          updated_at?: string | null
        }
        Update: {
          amount?: number
          created_at?: string | null
          error_message?: string | null
          id?: string
          invoice_id?: string | null
          member_id?: string | null
          payfast_response?: Json | null
          payfast_subscription_id?: string | null
          payment_id?: string | null
          registration_data?: Json | null
          status?: string
          transaction_type?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payfast_transactions_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payfast_transactions_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_attempts: {
        Row: {
          amount: number
          attempt_date: string | null
          attempt_number: number
          created_at: string | null
          error_message: string | null
          id: string
          invoice_id: string
          member_id: string
          payfast_response: Json | null
          status: string
        }
        Insert: {
          amount: number
          attempt_date?: string | null
          attempt_number: number
          created_at?: string | null
          error_message?: string | null
          id?: string
          invoice_id: string
          member_id: string
          payfast_response?: Json | null
          status: string
        }
        Update: {
          amount?: number
          attempt_date?: string | null
          attempt_number?: number
          created_at?: string | null
          error_message?: string | null
          id?: string
          invoice_id?: string
          member_id?: string
          payfast_response?: Json | null
          status?: string
        }
        Relationships: []
      }
      payment_failures: {
        Row: {
          booking_suspended: boolean | null
          booking_suspended_date: string | null
          created_at: string | null
          dobilling_transaction_id: string | null
          email_notifications_sent: string[] | null
          failure_count: number | null
          failure_type: string
          id: string
          invoice_id: string | null
          last_failure_date: string | null
          last_notification_date: string | null
          member_id: string
          payment_method_type: string
          penalty_fee_amount: number | null
          penalty_fee_charged: boolean | null
          penalty_fee_charged_date: string | null
          resolution_notes: string | null
          resolved: boolean | null
          resolved_by: string | null
          resolved_date: string | null
          transaction_id: string | null
          updated_at: string | null
        }
        Insert: {
          booking_suspended?: boolean | null
          booking_suspended_date?: string | null
          created_at?: string | null
          dobilling_transaction_id?: string | null
          email_notifications_sent?: string[] | null
          failure_count?: number | null
          failure_type: string
          id?: string
          invoice_id?: string | null
          last_failure_date?: string | null
          last_notification_date?: string | null
          member_id: string
          payment_method_type: string
          penalty_fee_amount?: number | null
          penalty_fee_charged?: boolean | null
          penalty_fee_charged_date?: string | null
          resolution_notes?: string | null
          resolved?: boolean | null
          resolved_by?: string | null
          resolved_date?: string | null
          transaction_id?: string | null
          updated_at?: string | null
        }
        Update: {
          booking_suspended?: boolean | null
          booking_suspended_date?: string | null
          created_at?: string | null
          dobilling_transaction_id?: string | null
          email_notifications_sent?: string[] | null
          failure_count?: number | null
          failure_type?: string
          id?: string
          invoice_id?: string | null
          last_failure_date?: string | null
          last_notification_date?: string | null
          member_id?: string
          payment_method_type?: string
          penalty_fee_amount?: number | null
          penalty_fee_charged?: boolean | null
          penalty_fee_charged_date?: string | null
          resolution_notes?: string | null
          resolved?: boolean | null
          resolved_by?: string | null
          resolved_date?: string | null
          transaction_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payment_failures_dobilling_transaction_id_fkey"
            columns: ["dobilling_transaction_id"]
            isOneToOne: false
            referencedRelation: "dobilling_transactions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_failures_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_failures_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_failures_resolved_by_fkey"
            columns: ["resolved_by"]
            isOneToOne: false
            referencedRelation: "staff_users"
            referencedColumns: ["id"]
          },
        ]
      }
      public_holidays: {
        Row: {
          affected_clubs: string[] | null
          affects_all_clubs: boolean | null
          created_at: string | null
          created_by: string | null
          description: string | null
          holiday_date: string
          id: string
          name: string
        }
        Insert: {
          affected_clubs?: string[] | null
          affects_all_clubs?: boolean | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          holiday_date: string
          id?: string
          name: string
        }
        Update: {
          affected_clubs?: string[] | null
          affects_all_clubs?: boolean | null
          created_at?: string | null
          created_by?: string | null
          description?: string | null
          holiday_date?: string
          id?: string
          name?: string
        }
        Relationships: []
      }
      sa_public_holidays: {
        Row: {
          created_at: string | null
          date: string
          day: number | null
          description: string | null
          holiday_name: string | null
          id: string
          is_fixed_date: boolean | null
          month: number | null
          name: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          date: string
          day?: number | null
          description?: string | null
          holiday_name?: string | null
          id?: string
          is_fixed_date?: boolean | null
          month?: number | null
          name: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          date?: string
          day?: number | null
          description?: string | null
          holiday_name?: string | null
          id?: string
          is_fixed_date?: boolean | null
          month?: number | null
          name?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      session_pricing: {
        Row: {
          created_at: string | null
          id: string
          is_active: boolean | null
          package_discount: number | null
          price: number
          session_type: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          package_discount?: number | null
          price: number
          session_type: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          package_discount?: number | null
          price?: number
          session_type?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      session_usage: {
        Row: {
          created_at: string | null
          id: string
          location_id: string | null
          member_id: string | null
          session_date: string
          session_type: string
          trainer_id: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          location_id?: string | null
          member_id?: string | null
          session_date: string
          session_type: string
          trainer_id?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          location_id?: string | null
          member_id?: string | null
          session_date?: string
          session_type?: string
          trainer_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "session_usage_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "session_usage_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
        ]
      }
      sessions: {
        Row: {
          branch_id: string
          created_at: string | null
          current_bookings: number | null
          end_time: string
          id: string
          is_active: boolean | null
          max_capacity: number
          session_date: string
          session_type: Database["public"]["Enums"]["session_type"]
          start_time: string
          trainer_id: string | null
          updated_at: string | null
        }
        Insert: {
          branch_id: string
          created_at?: string | null
          current_bookings?: number | null
          end_time: string
          id?: string
          is_active?: boolean | null
          max_capacity: number
          session_date: string
          session_type: Database["public"]["Enums"]["session_type"]
          start_time: string
          trainer_id?: string | null
          updated_at?: string | null
        }
        Update: {
          branch_id?: string
          created_at?: string | null
          current_bookings?: number | null
          end_time?: string
          id?: string
          is_active?: boolean | null
          max_capacity?: number
          session_date?: string
          session_type?: Database["public"]["Enums"]["session_type"]
          start_time?: string
          trainer_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sessions_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sessions_trainer_id_fkey"
            columns: ["trainer_id"]
            isOneToOne: false
            referencedRelation: "staff_users"
            referencedColumns: ["id"]
          },
        ]
      }
      staff_roles: {
        Row: {
          created_at: string | null
          id: string
          role: string
          staff_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          role: string
          staff_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          role?: string
          staff_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "staff_roles_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff_users"
            referencedColumns: ["id"]
          },
        ]
      }
      staff_users: {
        Row: {
          account_locked_until: string | null
          auth_user_id: string | null
          branch_id: string | null
          created_at: string | null
          email: string
          id: string
          is_active: boolean | null
          last_login: string | null
          login_attempts: number | null
          name: string
          password_hash: string | null
          password_reset_expires: string | null
          password_reset_token: string | null
          password_salt: string | null
          phone: string | null
          role: string
          surname: string
          updated_at: string | null
        }
        Insert: {
          account_locked_until?: string | null
          auth_user_id?: string | null
          branch_id?: string | null
          created_at?: string | null
          email: string
          id?: string
          is_active?: boolean | null
          last_login?: string | null
          login_attempts?: number | null
          name: string
          password_hash?: string | null
          password_reset_expires?: string | null
          password_reset_token?: string | null
          password_salt?: string | null
          phone?: string | null
          role: string
          surname: string
          updated_at?: string | null
        }
        Update: {
          account_locked_until?: string | null
          auth_user_id?: string | null
          branch_id?: string | null
          created_at?: string | null
          email?: string
          id?: string
          is_active?: boolean | null
          last_login?: string | null
          login_attempts?: number | null
          name?: string
          password_hash?: string | null
          password_reset_expires?: string | null
          password_reset_token?: string | null
          password_salt?: string | null
          phone?: string | null
          role?: string
          surname?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "staff_users_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
        ]
      }
      support_ticket_responses: {
        Row: {
          author_email: string | null
          author_name: string | null
          content: string
          created_at: string | null
          id: string
          is_customer_response: boolean | null
          is_internal: boolean | null
          sent_via_email: boolean | null
          staff_id: string | null
          ticket_id: string
          updated_at: string | null
        }
        Insert: {
          author_email?: string | null
          author_name?: string | null
          content: string
          created_at?: string | null
          id?: string
          is_customer_response?: boolean | null
          is_internal?: boolean | null
          sent_via_email?: boolean | null
          staff_id?: string | null
          ticket_id: string
          updated_at?: string | null
        }
        Update: {
          author_email?: string | null
          author_name?: string | null
          content?: string
          created_at?: string | null
          id?: string
          is_customer_response?: boolean | null
          is_internal?: boolean | null
          sent_via_email?: boolean | null
          staff_id?: string | null
          ticket_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "support_ticket_responses_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "support_ticket_responses_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "support_tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      support_tickets: {
        Row: {
          category: string | null
          chat_conversation_id: string | null
          chat_transcript: Json | null
          closed_at: string | null
          created_at: string | null
          created_by: string | null
          customer_email: string | null
          customer_name: string | null
          description: string
          id: string
          location_id: string | null
          member_id: string | null
          priority: string | null
          resolved_at: string | null
          source: string | null
          staff_assigned_id: string | null
          status: string | null
          subject: string
          ticket_number: string
          updated_at: string | null
        }
        Insert: {
          category?: string | null
          chat_conversation_id?: string | null
          chat_transcript?: Json | null
          closed_at?: string | null
          created_at?: string | null
          created_by?: string | null
          customer_email?: string | null
          customer_name?: string | null
          description: string
          id?: string
          location_id?: string | null
          member_id?: string | null
          priority?: string | null
          resolved_at?: string | null
          source?: string | null
          staff_assigned_id?: string | null
          status?: string | null
          subject: string
          ticket_number: string
          updated_at?: string | null
        }
        Update: {
          category?: string | null
          chat_conversation_id?: string | null
          chat_transcript?: Json | null
          closed_at?: string | null
          created_at?: string | null
          created_by?: string | null
          customer_email?: string | null
          customer_name?: string | null
          description?: string
          id?: string
          location_id?: string | null
          member_id?: string | null
          priority?: string | null
          resolved_at?: string | null
          source?: string | null
          staff_assigned_id?: string | null
          status?: string | null
          subject?: string
          ticket_number?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "support_tickets_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "staff_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "support_tickets_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "support_tickets_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "support_tickets_staff_assigned_id_fkey"
            columns: ["staff_assigned_id"]
            isOneToOne: false
            referencedRelation: "admin_users"
            referencedColumns: ["id"]
          },
        ]
      }
      ticket_attachments: {
        Row: {
          created_at: string | null
          file_name: string
          file_size: number | null
          file_url: string
          id: string
          response_id: string | null
          ticket_id: string
          uploaded_by: string | null
        }
        Insert: {
          created_at?: string | null
          file_name: string
          file_size?: number | null
          file_url: string
          id?: string
          response_id?: string | null
          ticket_id: string
          uploaded_by?: string | null
        }
        Update: {
          created_at?: string | null
          file_name?: string
          file_size?: number | null
          file_url?: string
          id?: string
          response_id?: string | null
          ticket_id?: string
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ticket_attachments_response_id_fkey"
            columns: ["response_id"]
            isOneToOne: false
            referencedRelation: "support_ticket_responses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ticket_attachments_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "support_tickets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ticket_attachments_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "staff_users"
            referencedColumns: ["id"]
          },
        ]
      }
      trainer_commissions: {
        Row: {
          commission_rate: number | null
          created_at: string | null
          id: string
          period_end: string | null
          period_start: string | null
          staff_id: string
          total_earned: number | null
          updated_at: string | null
        }
        Insert: {
          commission_rate?: number | null
          created_at?: string | null
          id?: string
          period_end?: string | null
          period_start?: string | null
          staff_id: string
          total_earned?: number | null
          updated_at?: string | null
        }
        Update: {
          commission_rate?: number | null
          created_at?: string | null
          id?: string
          period_end?: string | null
          period_start?: string | null
          staff_id?: string
          total_earned?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "trainer_commissions_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff_users"
            referencedColumns: ["id"]
          },
        ]
      }
      trainer_off_days: {
        Row: {
          created_at: string | null
          from_date: string
          id: string
          is_recurring: boolean | null
          reason: string | null
          recurrence_type: string | null
          to_date: string
          trainer_id: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          from_date?: string
          id?: string
          is_recurring?: boolean | null
          reason?: string | null
          recurrence_type?: string | null
          to_date?: string
          trainer_id: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          from_date?: string
          id?: string
          is_recurring?: boolean | null
          reason?: string | null
          recurrence_type?: string | null
          to_date?: string
          trainer_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "trainer_off_days_trainer_id_fkey"
            columns: ["trainer_id"]
            isOneToOne: false
            referencedRelation: "staff_users"
            referencedColumns: ["id"]
          },
        ]
      }
      trainer_profiles: {
        Row: {
          bio: string | null
          certifications: string[] | null
          created_at: string | null
          hourly_rate: number | null
          id: string
          is_active: boolean | null
          specialties: string[] | null
          staff_id: string | null
          updated_at: string | null
          years_experience: number | null
        }
        Insert: {
          bio?: string | null
          certifications?: string[] | null
          created_at?: string | null
          hourly_rate?: number | null
          id?: string
          is_active?: boolean | null
          specialties?: string[] | null
          staff_id?: string | null
          updated_at?: string | null
          years_experience?: number | null
        }
        Update: {
          bio?: string | null
          certifications?: string[] | null
          created_at?: string | null
          hourly_rate?: number | null
          id?: string
          is_active?: boolean | null
          specialties?: string[] | null
          staff_id?: string | null
          updated_at?: string | null
          years_experience?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "trainer_profiles_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff_users"
            referencedColumns: ["id"]
          },
        ]
      }
      trainer_schedules: {
        Row: {
          created_at: string | null
          day_of_week: number
          end_time: string
          id: string
          is_active: boolean | null
          location_id: string | null
          start_time: string
          trainer_id: string | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          day_of_week: number
          end_time: string
          id?: string
          is_active?: boolean | null
          location_id?: string | null
          start_time: string
          trainer_id?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          day_of_week?: number
          end_time?: string
          id?: string
          is_active?: boolean | null
          location_id?: string | null
          start_time?: string
          trainer_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "trainer_schedules_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trainer_schedules_trainer_id_fkey"
            columns: ["trainer_id"]
            isOneToOne: false
            referencedRelation: "staff_users"
            referencedColumns: ["id"]
          },
        ]
      }
      trainer_specialties: {
        Row: {
          created_at: string | null
          id: string
          is_active: boolean | null
          session_type: string
          staff_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          session_type: string
          staff_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          session_type?: string
          staff_id?: string
        }
        Relationships: []
      }
      trainer_work_hours: {
        Row: {
          created_at: string | null
          day_of_week: number
          end_time: string
          id: string
          is_active: boolean | null
          staff_id: string
          start_time: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          day_of_week: number
          end_time: string
          id?: string
          is_active?: boolean | null
          staff_id: string
          start_time: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          day_of_week?: number
          end_time?: string
          id?: string
          is_active?: boolean | null
          staff_id?: string
          start_time?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      trainers: {
        Row: {
          created_at: string | null
          email: string | null
          id: string
          is_active: boolean | null
          name: string
          phone: string | null
          specialties: string[] | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          email?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          phone?: string | null
          specialties?: string[] | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          email?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          phone?: string | null
          specialties?: string[] | null
          updated_at?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      calculate_processing_date: { Args: { due_date: string }; Returns: string }
      create_dobilling_batch: {
        Args: {
          p_batch_name?: string
          p_created_by?: string
          p_due_date: string
        }
        Returns: string
      }
      generate_all_sessions: { Args: { days_ahead?: number }; Returns: Json }
      generate_ticket_number: { Args: never; Returns: string }
      generate_trainer_sessions: {
        Args: { days_ahead?: number }
        Returns: Json
      }
      get_friend_bookings: {
        Args: { p_friend_id: string; p_member_id: string }
        Returns: {
          booking_id: string
          location_name: string
          session_date: string
          session_type: string
          start_time: string
          trainer_name: string
        }[]
      }
      get_pending_batches_for_submission: {
        Args: never
        Returns: {
          batch_id: string
          batch_name: string
          dobilling_batch_id: string
          due_date: string
          processing_date: string
          total_amount: number
          total_transactions: number
        }[]
      }
      is_business_day: { Args: { check_date: string }; Returns: boolean }
      reset_monthly_allocations: { Args: never; Returns: Json }
      seed_all_locations_fixed_schedules: { Args: never; Returns: Json }
      seed_fixed_schedules_for_location: {
        Args: { p_location_id: string }
        Returns: Json
      }
    }
    Enums: {
      booking_status: "confirmed" | "cancelled" | "completed"
      gym_booking_status: "confirmed" | "cancelled" | "completed" | "no_show"
      gym_session_type:
        | "one_on_one"
        | "two_on_one"
        | "group_boxfit"
        | "open_gym"
        | "yoga"
        | "sparring"
        | "run_club"
      session_type:
        | "1_on_1"
        | "2_on_1"
        | "group_boxfit"
        | "open_gym"
        | "yoga"
        | "sparring"
        | "run_club"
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
      booking_status: ["confirmed", "cancelled", "completed"],
      gym_booking_status: ["confirmed", "cancelled", "completed", "no_show"],
      gym_session_type: [
        "one_on_one",
        "two_on_one",
        "group_boxfit",
        "open_gym",
        "yoga",
        "sparring",
        "run_club",
      ],
      session_type: [
        "1_on_1",
        "2_on_1",
        "group_boxfit",
        "open_gym",
        "yoga",
        "sparring",
        "run_club",
      ],
    },
  },
} as const

