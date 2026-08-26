import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = "https://zeqlaqnarsuiyarchkey.supabase.co";
const SUPABASE_SECRET = "sb_secret_P8Op0J-qqG3QR8Z2hTkTGQ_XBBu0EjO";

const supabase = createClient(SUPABASE_URL, SUPABASE_SECRET);

async function testSupabaseClient() {
  const { data, error } = await supabase
    .from("automation_sessions")
    .select("*")
    .is("deleted_at", null);

  console.log("Error:", error);
  console.log("Data:", data);
}

testSupabaseClient();
