const headers = {
  apikey: "sb_secret_P8Op0J-qqG3QR8Z2hTkTGQ_XBBu0EjO",
  Authorization: "Bearer sb_secret_P8Op0J-qqG3QR8Z2hTkTGQ_XBBu0EjO",
  "Content-Type": "application/json",
  Prefer: "return=representation"
};

async function fixC2() {
  const patchUrl = "https://zeqlaqnarsuiyarchkey.supabase.co/rest/v1/automation_sessions?id=eq.40ee5236-57ef-4936-a5ab-66ef77ada57e";
  
  // As a test, link C2 to Miguel's user_id and give it valid test tokens (or C1's tokens for test verification)
  const body = {
    user_id: "7b2c892a-995b-4b05-8641-a76f8428b3e7",
    account_name: "Conta Google Ultra 2 (C2)",
    csrf_token: "test_csrf_token_c2_value|test_hash",
    callback_url: "https%3A%2F%2Flabs.google%2Ffx%2Ftools%2Fflow",
    session_token: "test_session_token_c2_value_sample_jwe"
  };

  console.log("Updating CONTA 02 (C2) in Supabase...");
  const res = await fetch(patchUrl, {
    method: "PATCH",
    headers,
    body: JSON.stringify(body)
  });
  const data = await res.json();
  console.log("Updated row:", data);
}

fixC2();
