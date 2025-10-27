import { createClient } from '@supabase/supabase-js'

const supabaseUrl = "https://wofvmxfxznryeauuazie.supabase.co";
const supabaseAnonKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndvZnZteGZ4em5yeWVhdXVhemllIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjA3MzI2MTksImV4cCI6MjA3NjMwODYxOX0.J7rWnhp7XWAsSeOPujqZm7JBWax1MkbTnueqXz3Rs6M";

// Create Supabase client instance
export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// Export types for TypeScript
export type Database = {
  public: {
    Tables: {
      members: {
        Row: {
          id: string
          member_id: string
          first_name: string
          last_name: string
          email: string
          phone: string
          branch: string
          id_passport_number: string
          date_of_birth: string
          first_billing_date: string
          last_billing_date: string
          package_id: string
          membership_status: string
          status: string
          created_at: string
          updated_at: string
        }
        Insert: {
          member_id: string
          first_name: string
          last_name: string
          email: string
          phone: string
          branch: string
          id_passport_number: string
          date_of_birth: string
          first_billing_date: string
          last_billing_date: string
          package_id: string
          membership_status?: string
          status?: string
        }
        Update: {
          member_id?: string
          first_name?: string
          last_name?: string
          email?: string
          phone?: string
          branch?: string
          id_passport_number?: string
          date_of_birth?: string
          first_billing_date?: string
          last_billing_date?: string
          package_id?: string
          membership_status?: string
          status?: string
        }
      }
      invoices: {
        Row: {
          id: string
          member_id: string
          invoice_number: string
          amount: number
          due_date: string
          status: string
          notes: string
          package_id: string
          created_at: string
          updated_at: string
        }
      }
      membership_packages: {
        Row: {
          id: string
          name: string
          price: number
          billing_cycle: string
          description: string
          created_at: string
          updated_at: string
        }
      }
    }
  }
}