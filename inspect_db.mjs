
const headers = {
  apikey: "sb_secret_P8Op0J-qqG3QR8Z2hTkTGQ_XBBu0EjO",
  Authorization: "Bearer sb_secret_P8Op0J-qqG3QR8Z2hTkTGQ_XBBu0EjO"
};

async function inspectUsers() {
  console.log("=== CLIENT USERS ===");
  const res = await fetch("https://zeqlaqnarsuiyarchkey.supabase.co/rest/v1/client_users?select=*", { headers });
  const users = await res.json();
  console.log(users);

  console.log("\n=== ALL AUTOMATION SESSIONS ===");
  const sRes = await fetch("https://zeqlaqnarsuiyarchkey.supabase.co/rest/v1/automation_sessions?select=*", { headers });
  const sessions = await sRes.json();
  console.log(sessions);
}

inspectUsers();
