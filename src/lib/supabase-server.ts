import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

const MASTER_SUPABASE_URL = "https://zeqlaqnarsuiyarchkey.supabase.co";
const MASTER_SERVICE_ROLE_KEY = "sb_secret_P8Op0J-qqG3QR8Z2hTkTGQ_XBBu0EjO";

const SUPABASE_URL =
  (typeof process !== "undefined" && process.env?.SUPABASE_URL) ||
  (typeof import.meta !== "undefined" && import.meta.env?.VITE_SUPABASE_URL) ||
  MASTER_SUPABASE_URL;

const SUPABASE_SERVICE_ROLE_KEY =
  (typeof process !== "undefined" && (process.env?.SUPABASE_SERVICE_ROLE_KEY || process.env?.SUPABASE_SECRET)) ||
  MASTER_SERVICE_ROLE_KEY;

export const supabaseAdmin = createClient<Database>(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
  },
});
