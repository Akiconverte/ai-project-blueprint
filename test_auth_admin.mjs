const SUPABASE_URL = "https://zeqlaqnarsuiyarchkey.supabase.co";
const SUPABASE_SECRET = "sb_secret_P8Op0J-qqG3QR8Z2hTkTGQ_XBBu0EjO";

async function testAuthAdmin() {
  const url = `${SUPABASE_URL}/auth/v1/admin/users?page=1&per_page=50`;
  const res = await fetch(url, {
    headers: { apikey: SUPABASE_SECRET, Authorization: `Bearer ${SUPABASE_SECRET}` }
  });
  console.log("Status:", res.status);
  const data = await res.json();
  console.log("Data:", data);
}

testAuthAdmin();
