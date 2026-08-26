async function testCreate3rdSession() {
  const res = await fetch("https://flowaki.lovable.app/api/sessions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      accountName: "Conta Google Ultra 3 (C3)",
      targetUrl: "https://labs.google/fx/tools/flow",
      csrfToken: "sample_csrf_token_c3",
      callbackUrl: "https%3A%2F%2Flabs.google%2Ffx%2Fpt%2Ftools%2Fflow",
      sessionToken: "sample_session_token_c3"
    })
  });

  const data = await res.json();
  console.log("Status:", res.status);
  console.log("Response:", data);
}

testCreate3rdSession();
