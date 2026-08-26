const SUPABASE_URL = "https://zeqlaqnarsuiyarchkey.supabase.co";
const ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InplcWxhcW5hcnN1aXlhcmNoa2V5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODcyMTUzMDAsImV4cCI6MjEwMjc5MTMwMH0.pUnLaiFymexABSsIwIYhdyDNNw80VvcWPjxa6UHVa2w";
const SECRET_KEY = "sb_secret_P8Op0J-qqG3QR8Z2hTkTGQ_XBBu0EjO";

async function testFetchKeys() {
  const url = `${SUPABASE_URL}/rest/v1/automation_sessions?select=*&deleted_at=is.null`;

  console.log("Testing with ANON_KEY (JWT)...");
  try {
    const res1 = await fetch(url, {
      headers: { apikey: ANON_KEY, Authorization: `Bearer ${ANON_KEY}` }
    });
    console.log("Anon Key Status:", res1.status);
    const data1 = await res1.json();
    console.log("Anon Key Data count:", Array.isArray(data1) ? data1.length : data1);
  } catch (e) {
    console.error("Anon Key error:", e);
  }

  console.log("\nTesting with SECRET_KEY (sb_secret)...");
  try {
    const res2 = await fetch(url, {
      headers: { apikey: SECRET_KEY, Authorization: `Bearer ${SECRET_KEY}` }
    });
    console.log("Secret Key Status:", res2.status);
    const data2 = await res2.json();
    console.log("Secret Key Data count:", Array.isArray(data2) ? data2.length : data2);
  } catch (e) {
    console.error("Secret Key error:", e);
  }
}

testFetchKeys();
