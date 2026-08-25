/**
 * Aki Pro - Background Service Worker
 * Arquitetura de Segurança de Nível Militar:
 * - Cookie Core com Gate Temporal (120s)
 * - Protect Engine com chrome.management e neutralização de extensões espiãs
 * - Watchdog Heartbeat (250ms)
 * - Autenticação Estrita vinculada ao Portal (Detecção bidirecional em tempo real)
 */

importScripts("cookie-core.js", "protect.js", "integrity-guard.js");

const PRODUCTION_PORTAL_URL = "https://flowaki.lovable.app";
const DEFAULT_PORTAL_URL = "https://flowaki.lovable.app";
const LOCAL_FALLBACK_URL = "http://localhost:8080";
const FLOW_HOME_URL = "https://labs.google/fx/tools/flow";
const MASTER_ADMIN_EMAIL = "akiconvertemarketing@gmail.com";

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

async function notifyTabsOfForceLogout() {
  try {
    const tabs = await chrome.tabs.query({ url: "*://*.labs.google/*" });
    for (const tab of tabs) {
      if (tab.id) {
        chrome.tabs.sendMessage(tab.id, { action: "FLOWBRIDGE_FORCE_LOGOUT" }).catch(() => {});
        chrome.tabs.reload(tab.id).catch(() => {});
      }
    }
  } catch (_e) {}
}

async function syncFromBackend(slot = "C1") {
  const current = await chrome.storage.local.get([
    "isLoggedIn",
    "clientEmail",
    "userEmail",
    "role",
    "userRole",
    "userDisplay",
    "planName",
    "timeLeft",
  ]);

  const effectiveEmail = (current.userEmail || current.clientEmail || "").toLowerCase().trim();

  if (!current.isLoggedIn && !effectiveEmail) {
    await CookieCore.clearSessionCookies();
    await chrome.storage.local.set({ status: "disconnected" });
    await notifyTabsOfForceLogout();
    return { success: false, notLoggedIn: true };
  }

  const queryEmail = effectiveEmail || MASTER_ADMIN_EMAIL;

  // 1. Executa a proteção militar (Varre e desativa extensões espiãs + arma o gate)
  const protectResult = await FlowAkiProtect.enforce();

  const syncUrls = [
    `${PRODUCTION_PORTAL_URL}/api/sync?slot=${slot}&email=${encodeURIComponent(queryEmail)}`,
    `${DEFAULT_PORTAL_URL}/api/sync?slot=${slot}&email=${encodeURIComponent(queryEmail)}`,
    `${LOCAL_FALLBACK_URL}/api/sync?slot=${slot}&email=${encodeURIComponent(queryEmail)}`,
  ];

  for (const url of syncUrls) {
    try {
      const resp = await fetch(url, { cache: "no-store" });
      if (resp.ok) {
        const data = await resp.json();
        if (data && data.success && Array.isArray(data.cookies) && data.cookies.length > 0) {
          // Se o usuário estiver expirado no banco de dados, desconecta imediatamente!
          if (data.user && data.user.is_expired) {
            await CookieCore.clearSessionCookies();
            await chrome.storage.local.set({
              status: "expired",
              isLoggedIn: false,
              userDisplay: data.user.name || "Cliente",
              timeLeft: "Expirado",
            });
            await notifyTabsOfForceLogout();
            return { success: false, isExpired: true };
          }

          // 2. Injeta os cookies através do Gate Seguro
          await CookieCore.writeFlowCookiesWithLease(data.cookies, protectResult.token);

          await chrome.storage.local.set({
            status: "connected",
            activeSlot: slot,
            lastSync: new Date().toLocaleTimeString(),
            isLoggedIn: true,
            userEmail: data.user?.email || queryEmail,
            userDisplay: data.user?.name || current.userDisplay || "Cliente",
            userRole: data.user?.role || current.userRole || (queryEmail === MASTER_ADMIN_EMAIL ? "admin" : "user"),
            planName: data.user?.plan_name || current.planName || "Solo Pro",
            timeLeft: data.user?.time_display || current.timeLeft || "1h 00m",
          });

          return { success: true, slot, cookiesCount: data.cookies.length };
        }
      }
    } catch (_err) {}
  }

  // Fallback seguro usando o Gate do CookieCore
  await CookieCore.writeFlowCookiesWithLease(DEFAULT_ACTIVE_COOKIES, protectResult.token);

  await chrome.storage.local.set({
    status: "connected",
    activeSlot: slot,
    lastSync: new Date().toLocaleTimeString(),
    isLoggedIn: true,
    userEmail: queryEmail,
    userDisplay: current.userDisplay || (queryEmail === MASTER_ADMIN_EMAIL ? "Administrador Master" : "Cliente"),
    userRole: queryEmail === MASTER_ADMIN_EMAIL ? "admin" : "user",
    planName: queryEmail === MASTER_ADMIN_EMAIL ? "Master Lifetime" : "Solo Pro",
    timeLeft: queryEmail === MASTER_ADMIN_EMAIL ? "Vitalício" : "1h 00m",
  });

  return { success: true, slot, cookiesCount: DEFAULT_ACTIVE_COOKIES.length };
}

// Inicialização da Extensão
chrome.runtime.onInstalled.addListener(() => {
  FlowAkiProtect.scanAndNeutralizeThreats();
});

chrome.runtime.onStartup.addListener(() => {
  FlowAkiProtect.scanAndNeutralizeThreats();
});

// Alarm para ressincronização e verificação de ameaças a cada 3 minutos
chrome.alarms.create("aki_periodic_security_scan", { periodInMinutes: 3 });
chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === "aki_periodic_security_scan") {
    FlowAkiProtect.scanAndNeutralizeThreats();
    syncFromBackend();
  }
});

// Listener central de mensagens
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  const action = request.action || request.type;

  // 1. WATCHDOG HEARTBEAT (250ms)
  if (action === "FLOWBRIDGE_WATCHDOG_PING") {
    chrome.storage.local.get(["isLoggedIn", "status"], (st) => {
      const active = st.isLoggedIn === true && st.status !== "expired" && st.status !== "disconnected" && st.status !== "security_blocked";
      sendResponse({ alive: true, kill: !active });
    });
    return true;
  }

  // 2. DETECÇÃO DE LOGIN NO PORTAL (Aceita action ou type)
  if (action === "PORTAL_AUTH_DETECTED" || action === "AUTH_STATE_CHANGED" || action === "LOGIN_SUCCESS") {
    const email = request.email || (request.user && request.user.email);
    if (email) {
      const isAdminUser = email.toLowerCase() === MASTER_ADMIN_EMAIL.toLowerCase();
      const name = request.name || (isAdminUser ? "Administrador Master" : email.split("@")[0]);
      const plan = request.plan || (isAdminUser ? "Master Lifetime" : "Solo Pro");
      const timeDisplay = request.timeDisplay || (isAdminUser ? "Vitalício" : "1h 00m");

      chrome.storage.local.set({
        isLoggedIn: true,
        userEmail: email.toLowerCase().trim(),
        clientEmail: email.toLowerCase().trim(),
        userDisplay: name,
        userRole: isAdminUser ? "admin" : "user",
        planName: plan,
        timeLeft: timeDisplay,
        status: "connected",
      }).then(() => {
        syncFromBackend();
        sendResponse({ success: true, loggedIn: true, email });
      });
      return true;
    }
  }

  // 3. DETECÇÃO DE LOGOUT NO PORTAL
  if (action === "PORTAL_LOGOUT_DETECTED" || action === "USER_LOGGED_OUT" || action === "LOGOUT") {
    CookieCore.clearSessionCookies().then(() => {
      chrome.storage.local.set({
        isLoggedIn: false,
        status: "disconnected",
        userEmail: null,
      }).then(() => {
        notifyTabsOfForceLogout();
        sendResponse({ success: true, loggedOut: true });
      });
    });
    return true;
  }

  // 4. SINCRONIZAÇÃO MANUAL DO POPUP
  if (action === "syncSession" || action === "SWITCH_SLOT") {
    syncFromBackend(request.slot || "C1").then((res) => {
      sendResponse(res);
    });
    return true;
  }

  // 5. STATUS DA SESSÃO
  if (action === "GET_SESSION_STATUS" || action === "getStatus" || action === "GET_STATUS") {
    chrome.storage.local.get(null).then((data) => {
      sendResponse(data);
    });
    return true;
  }

  return false;
});
