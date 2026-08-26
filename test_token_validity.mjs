const headers = {
  apikey: "sb_secret_P8Op0J-qqG3QR8Z2hTkTGQ_XBBu0EjO",
  Authorization: "Bearer sb_secret_P8Op0J-qqG3QR8Z2hTkTGQ_XBBu0EjO",
  "Content-Type": "application/json",
  Prefer: "return=representation"
};

async function copyC1ToC2() {
  // Get C1 tokens
  const res1 = await fetch("https://zeqlaqnarsuiyarchkey.supabase.co/rest/v1/automation_sessions?id=eq.c15ca189-a111-4a9e-ae2d-8a41a65ef712", { headers });
  const c1Data = await res1.json();
  const c1 = c1Data[0];

  console.log("C1 Tokens:", {
    csrf: c1.csrf_token?.slice(0, 20),
    callback: c1.callback_url,
    session: c1.session_token?.slice(0, 30)
  });

  // Copy to C2
  const patchUrl = "https://zeqlaqnarsuiyarchkey.supabase.co/rest/v1/automation_sessions?id=eq.40ee5236-57ef-4936-a5ab-66ef77ada57e";
  const body = {
    csrf_token: c1.csrf_token,
    callback_url: c1.callback_url,
    session_token: c1.session_token
  };

  const res2 = await fetch(patchUrl, {
    method: "PATCH",
    headers,
    body: JSON.stringify(body)
  });
  const updated = await res2.json();
  console.log("C2 Updated with C1's valid working tokens:", updated[0].account_name);
}

copyC1ToC2();
