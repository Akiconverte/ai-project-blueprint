
const url = "https://zeqlaqnarsuiyarchkey.supabase.co/rest/v1/automation_sessions?select=id,user_id,account_name,created_at,csrf_token,callback_url,session_token&deleted_at=is.null";
const headers = {
  apikey: "sb_secret_P8Op0J-qqG3QR8Z2hTkTGQ_XBBu0EjO",
  Authorization: "Bearer sb_secret_P8Op0J-qqG3QR8Z2hTkTGQ_XBBu0EjO"
};

async function testSupabase() {
  console.log("--- TEST 1: SUPABASE AUTOMATION SESSIONS ---");
  const res = await fetch(url, { headers });
  const data = await res.json();
  console.log("Total sessions:", Array.isArray(data) ? data.length : data);
  if (Array.isArray(data)) {
    data.forEach((s, i) => {
      console.log(`\nSlot C${i+1}:`);
      console.log("  ID:", s.id);
      console.log("  Account Name:", s.account_name);
      console.log("  User ID:", s.user_id);
      console.log("  CSRF Token Present:", Boolean(s.csrf_token));
      console.log("  Callback URL Present:", Boolean(s.callback_url));
      console.log("  Session Token Present:", Boolean(s.session_token));
    });
  }
}

async function testSyncEndpoint(email, slot) {
  console.log(`\n--- TEST 2: PRODUCTION /api/sync (email=${email}, slot=${slot}) ---`);
  const syncUrl = `https://flowaki.lovable.app/api/sync?email=${encodeURIComponent(email)}&slot=${slot}`;
  try {
    const res = await fetch(syncUrl);
    console.log("Status Code:", res.status);
    const json = await res.json();
    console.log("Response Success:", json.success);
    console.log("Active Slot:", json.active_slot);
    console.log("Active Session ID:", json.active_session_id);
    console.log("Available Slots:", json.available_slots);
    console.log("User Data:", json.user);
    console.log("Cookies Returned Count:", json.cookies?.length);
    if (json.cookies) {
      json.cookies.forEach(c => console.log("  - Cookie:", c.name, "Domain:", c.domain, "Value Length:", c.value?.length));
    }
  } catch (err) {
    console.error("Error calling /api/sync:", err);
  }
}

async function run() {
  await testSupabase();
  await testSyncEndpoint("miguelmachadolexenergia@gmail.com", "C1");
  await testSyncEndpoint("miguelmachadolexenergia@gmail.com", "C2");
}

run();
