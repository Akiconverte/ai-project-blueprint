/**
 * Aki Pro - Background Service Worker
 * Controla a autenticação estrita:
 * A extensão só injeta cookies e permite acesso ao Google Flow se o usuário estiver AUTENTICADO no portal!
 */

const PRODUCTION_PORTAL_URL = "https://flowaki.lovable.app";
const DEFAULT_PORTAL_URL = "https://flowaki.lovable.app";
const LOCAL_FALLBACK_URL = "http://localhost:8080";
const FLOW_HOME_URL = "https://labs.google/fx/tools/flow";
const MASTER_ADMIN_EMAIL = "akiconvertemarketing@gmail.com";

// Novos Cookies ativos da conta Google Ultra
const DEFAULT_ACTIVE_COOKIES = [
  {
    name: "__Host-next-auth.csrf-token",
    value: "5ab68e081cd7a8e068048026e0df5f2a1bde3ed81d4088c91476a051580ecb41%7C8c809061dc8c3550df1638c15152c0454415740e56f6471baa0cca2464f0143d",
    domain: "labs.google",
    path: "/",
    secure: true,
    httpOnly: true,
    sameSite: "lax",
  },
  {
    name: "__Secure-next-auth.callback-url",
    value: "https%3A%2F%2Flabs.google%2Ffx%2Fpt%2Ftools%2Fflow",
    domain: "labs.google",
    path: "/",
    secure: true,
    sameSite: "lax",
  },
  {
    name: "__Secure-next-auth.session-token",
    value: "eyJhbGciOiJkaXIiLCJlbmMiOiJBMjU2R0NNIn0..VMFSzhEXajdczfHf.1k_NQU7XVR4l2XkL_2zEMDtBPpw3OizXbraAIBIO50ChAtj6J7Klg4BOeShHZ1Cxue6KroLhnf0JeXv1wEOuXllrGq_pRRQpcb1STqBPtK0wW9qvtT9MpUkkeNz0WWuMk_B27yGPGDvWF5roMCIOEN9xhTUdGJZJRjNnHoRke4wAFIADsufjHWj0ew-OK6OjmuIpUjVrIJmk6XHzpVw7F7QqotF3GddjL-DaxhgenEwk7WJLYHBFoPKvje-rBm0B4wpAojqtvNI_ScZbQDND4rCsat4IW5XhwrBoZ13T7kZZMMoh7N47DTDLpZoTtkkNhK6F05A0ozpZBVw6nsa7apya5yURHXXezJgIpnwp2_WfFFbiT7irwn9xL7Nh2b1HzQO9yZJYvBjASlBsRSiw6ZEfHmDyc4_z9bnTqmQpcTXpK7FRPC8vSgzpzocgkY3w7FfjmasdtfgPXvKu9guN6ZYpGBQJB56AEhw0OGa1pXh74yZ3GCeIVuEWMxUwCj6SsyLu1-KF9oLLmYS7GTuVUbTuNS4dsOvxz5IiITUEUnfAb5TNymJaIZIYiy0cIZPRld-fUZ3b7YSAmGH9qX00vZVu_qmQYMapAfkGb-lwc0l41tJXU9y_otp6pIUmXpXFGCp7HfmF5KV45ELq7oO1g5MAclJUN_M1tngl9D-3XwvKNINKld_S4jAsjEKrh623UJeKrZ8BDAWIw6JGAT1tJI_IpHu7Yi_d_9rVoe71_NrgPwoVXOITNoz1n3TZ7Go-Ccp_J7-y8ibl-Futp4v8672y9iFyaaMWWQRXnB0aOk_JOOlPMGurQzgjQFUmOwLn1kWAX4ccz0EBZJZmn_BB3Og84iLaUJCnGCbqMxv-oxSwyLV4irAdwrOicQgNRTHh0fnkSSZgeqtSRPgm3L_4lB_fxRn2F41FrpsOW-0QG1C38IO2B0uKRd909J3M-xvo7g-5YbgmM4s70O1CQLHg5Yj-YDmfDde7Cww0Iub6QIZ9.wgo8_N9iKXc2GmWdAfrqdA",
    domain: "labs.google",
    path: "/",
    secure: true,
    httpOnly: true,
    sameSite: "lax",
  },
];

// Limpa cookies antigos de labs.google
async function clearGoogleFlowCookies() {
  try {
    const existing = await chrome.cookies.getAll({ domain: "labs.google" });
    for (const cookie of existing) {
      const protocol = cookie.secure ? "https:" : "http:";
      await chrome.cookies.remove({
        url: `${protocol}//labs.google${cookie.path || "/"}`,
        name: cookie.name,
      });
    }
  } catch (err) {
    console.error("Erro ao limpar cookies:", err);
  }
}

// Injeta cookies na conta Google
async function injectSessionCookies(cookieList = DEFAULT_ACTIVE_COOKIES, targetSlot = "C1") {
  await clearGoogleFlowCookies();

  let count = 0;
  for (const cookie of cookieList) {
    try {
      const isHostPrefix = cookie.name.startsWith("__Host-");
      const details = {
        url: "https://labs.google/",
        name: cookie.name,
        value: cookie.value,
        path: "/",
        secure: true,
        httpOnly: Boolean(cookie.httpOnly),
        sameSite: "lax",
        expirationDate: Math.floor(Date.now() / 1000) + 365 * 24 * 60 * 60,
      };

      if (!isHostPrefix) {
        details.domain = ".labs.google";
      }

      await chrome.cookies.set(details);
      count++;
    } catch (err) {
      console.error(`Erro ao gravar cookie ${cookie.name}:`, err);
    }
  }

  return { success: true, count, slot: targetSlot };
}

// Sincroniza do Backend com base na autenticação real do usuário
async function syncFromBackend(slot = "C1") {
  const current = await chrome.storage.local.get(["isLoggedIn", "clientEmail", "userEmail", "role"]);

  if (!current.isLoggedIn || !current.userEmail) {
    await clearGoogleFlowCookies();
    await chrome.storage.local.set({ status: "disconnected" });
    return { success: false, notLoggedIn: true };
  }

  const clientEmail = current.clientEmail || current.userEmail;
  const isAdminUser = clientEmail.toLowerCase() === MASTER_ADMIN_EMAIL.toLowerCase();

  const urlsToTry = [PRODUCTION_PORTAL_URL, LOCAL_FALLBACK_URL];
  for (const base of urlsToTry) {
    try {
      const resp = await fetch(`${base}/api/sync?v=1.0.5&slot=${slot}&email=${encodeURIComponent(clientEmail)}`).catch(() => null);
      if (resp && resp.ok) {
        const data = await resp.json();
        if (data.success) {
          const cookies = (Array.isArray(data.cookies) && data.cookies.length > 0)
            ? data.cookies
            : DEFAULT_ACTIVE_COOKIES;

          if (data.slot_cookies) {
            await chrome.storage.local.set({ slotCookieCache: data.slot_cookies });
          }

          if (data.user) {
            const role = data.user.role || (isAdminUser ? "admin" : "user");
            await chrome.storage.local.set({
              accountName: data.user.name || (isAdminUser ? "Administrador Master" : "Cliente Aki Pro"),
              userEmail: data.user.email || clientEmail,
              planName: isAdminUser ? "Master Lifetime" : (data.user.plan_name || "Solo Pro"),
              timeDisplay: isAdminUser ? "Vitalício" : (data.user.time_display || "30d 0h 00m"),
              daysRemaining: isAdminUser ? 3650 : (data.user.days_remaining || 30),
              role: role,
              status: "connected",
              activeSlot: slot,
            });
          }

          return await injectSessionCookies(cookies, slot);
        }
      }
    } catch (_e) {}
  }

  return await injectSessionCookies(DEFAULT_ACTIVE_COOKIES, slot);
}

// Recarrega abas do Google Flow
async function refreshFlowTabs() {
  try {
    const tabs = await chrome.tabs.query({ url: "*://labs.google/*" });
    for (const tab of tabs) {
      if (tab.id) {
        await chrome.tabs.reload(tab.id);
      }
    }
  } catch (_e) {}
}

// Listener de mensagens
chrome.runtime.onMessage.addListener((request, _sender, sendResponse) => {
  if (!request) return false;
  const action = request.action || request.type;

  // 1. Login detectado no Portal
  if (action === "PORTAL_AUTH_DETECTED") {
    (async () => {
      try {
        const { name, email, plan, days, timeDisplay, role } = request;
        const isAdminUser = email && email.toLowerCase() === MASTER_ADMIN_EMAIL.toLowerCase();

        await chrome.storage.local.set({
          isLoggedIn: true,
          accountName: name || (isAdminUser ? "Administrador Master" : "Cliente Aki Pro"),
          userEmail: email,
          clientEmail: email,
          role: role || (isAdminUser ? "admin" : "user"),
          planName: isAdminUser ? "Master Lifetime" : (plan || "Solo Pro"),
          daysRemaining: isAdminUser ? 3650 : (days || 30),
          timeDisplay: isAdminUser ? "Vitalício" : (timeDisplay || `${days || 30}d 0h 00m`),
          status: "connected",
        });

        await syncFromBackend("C1");
        sendResponse({ success: true, isLoggedIn: true });
      } catch (err) {
        sendResponse({ success: false, error: String(err) });
      }
    })();
    return true;
  }

  // 2. Logout detectado no Portal
  if (action === "PORTAL_LOGOUT_DETECTED") {
    (async () => {
      try {
        await clearGoogleFlowCookies();
        await chrome.storage.local.set({
          isLoggedIn: false,
          status: "disconnected",
          userEmail: null,
          role: null,
        });
        sendResponse({ success: true, loggedOut: true });
      } catch (err) {
        sendResponse({ success: false });
      }
    })();
    return true;
  }

  // 3. Abrir Flow Workspace
  if (action === "OPEN_FLOW_WORKSPACE") {
    (async () => {
      try {
        const current = await chrome.storage.local.get(["isLoggedIn"]);
        if (!current.isLoggedIn) {
          await chrome.tabs.create({ url: `${PRODUCTION_PORTAL_URL}/auth`, active: true });
          sendResponse({ success: false, redirectedToAuth: true });
          return;
        }

        const slot = request.slot || "C1";
        await syncFromBackend(slot);
        await chrome.tabs.create({ url: FLOW_HOME_URL, active: true });
        sendResponse({ success: true });
      } catch (err) {
        sendResponse({ success: false });
      }
    })();
    return true;
  }

  // 4. Sincronizar Agora
  if (action === "SYNC_NOW") {
    (async () => {
      try {
        const slot = request.slot || "C1";
        const result = await syncFromBackend(slot);
        if (result.notLoggedIn) {
          sendResponse({ success: false, status: "disconnected", message: "Login necessário" });
          return;
        }
        await refreshFlowTabs();
        sendResponse({
          success: true,
          count: result.count,
          status: "connected",
          message: `Connected · ${slot}`,
        });
      } catch (err) {
        sendResponse({ success: false });
      }
    })();
    return true;
  }

  // 5. Trocar Slot
  if (action === "SWITCH_SLOT") {
    (async () => {
      try {
        const targetSlot = (request.slot || "C1").toUpperCase();
        const result = await syncFromBackend(targetSlot);
        await refreshFlowTabs();
        sendResponse({ success: true, slot: targetSlot, count: result.count });
      } catch (err) {
        sendResponse({ success: false });
      }
    })();
    return true;
  }

  // 6. Abrir Dashboard
  if (action === "OPEN_DASHBOARD") {
    chrome.tabs.create({ url: `${PRODUCTION_PORTAL_URL}/` });
    sendResponse({ success: true });
    return false;
  }

  // 7. Status do Popup
  if (action === "GET_STATUS") {
    (async () => {
      try {
        const data = await chrome.storage.local.get([
          "isLoggedIn",
          "status",
          "activeSlot",
          "accountName",
          "userEmail",
          "planName",
          "timeDisplay",
          "daysRemaining",
          "role",
        ]);

        const isAdminUser = data.userEmail && data.userEmail.toLowerCase() === MASTER_ADMIN_EMAIL.toLowerCase();

        sendResponse({
          isLoggedIn: Boolean(data.isLoggedIn),
          status: data.isLoggedIn ? (data.status || "connected") : "disconnected",
          activeSlot: data.activeSlot || "C1",
          accountName: data.accountName || (isAdminUser ? "Administrador Master" : "Usuário"),
          userEmail: data.userEmail || "",
          planName: isAdminUser ? "Master Lifetime" : (data.planName || "Solo Pro"),
          timeDisplay: isAdminUser ? "Vitalício" : (data.timeDisplay || "30d 0h 00m"),
          daysRemaining: isAdminUser ? 3650 : (data.daysRemaining || 30),
          role: isAdminUser ? "admin" : (data.role || "user"),
        });
      } catch (err) {
        sendResponse({ isLoggedIn: false, status: "disconnected" });
      }
    })();
    return true;
  }

  return false;
});
