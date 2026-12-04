import { createClient } from "@supabase/supabase-js";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

const MASTER_SUPABASE_URL = "https://zeqlaqnarsuiyarchkey.supabase.co";
const MASTER_SERVICE_ROLE_KEY = "sb_secret_P8Op0J-qqG3QR8Z2hTkTGQ_XBBu0EjO";

const SUPABASE_URL =
  (typeof process !== "undefined" && process.env?.["SUPABASE_URL"]) ||
  (typeof import.meta !== "undefined" && import.meta.env?.["VITE_SUPABASE_URL"]) ||
  MASTER_SUPABASE_URL;

const SUPABASE_SERVICE_ROLE_KEY = MASTER_SERVICE_ROLE_KEY;

export const supabaseAdmin = createClient<Database>(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
  },
});

// client_users exists in the live database but is not yet reflected in the
// generated Database types (regeneration requires a healthy cloud project).
// This alias keeps full row typing for the admin user-management routes.
type DatabaseWithClientUsers = Database & {
  public: Database["public"] & {
    Tables: Database["public"]["Tables"] & {
      client_users: {
        Row: {
          id: string;
          email: string;
          name: string;
          role: string;
          plan_name: string;
          expires_at: string;
          is_active: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          email: string;
          name: string;
          role?: string;
          plan_name?: string;
          expires_at?: string;
          is_active?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          name?: string;
          role?: string;
          plan_name?: string;
          expires_at?: string;
          is_active?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
    };
  };
};

export const supabaseAdminFull = supabaseAdmin as unknown as SupabaseClient<DatabaseWithClientUsers>;
