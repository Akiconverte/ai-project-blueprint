/**
 * Aki Pro - Background Service Worker
 * Conexão segura e gerenciamento de sessões com https://flowaki.lovable.app
 */

importScripts("cookie-core.js", "protect.js", "integrity-guard.js");

const PRODUCTION_PORTAL_URL = "https://flowaki.lovable.app";
const DEFAULT_PORTAL_URL = "https://flowaki.lovable.app";
const MASTER_ADMIN_EMAIL = "akiconvertemarketing@gmail.com";

async function notifyTabsOfForceLogout() {
  try {
    const tabs = await chrome.tabs.query({ url: "*://*.labs.google/*" });
    for (const tab of tabs) {
      if (tab.id) {
        chrome.tabs.sendMessage(tab.id, { action: "FLOWBRIDGE_FORCE_LOGOUT" }).catch(() => {});
      }
    }
  } catch (_e) {}
}

async function triggerGoogleFlowSignout() {
  try {
    await fetch("https://labs.google/fx/api/auth/signout", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
    }).catch(() => {});
  } catch (_e) {}
}

async function performCompleteLogout() {
  CookieCore.disarmInjectGate();
  await triggerGoogleFlowSignout();
  await CookieCore.clearSessionCookies();
  await chrome.storage.local.clear();
  await chrome.storage.local.set({
    isLoggedIn: false,
    status: "disconnected",
    userEmail: "",
    clientEmail: "",
    userDisplay: "",
    planName: "",
    timeLeft: "",
  });
  await notifyTabsOfForceLogout();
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

  // Se não houver e-mail logado, desloga a extensão imediatamente
  if (!effectiveEmail) {
    await performCompleteLogout();
    return { success: false, error: "Nenhum usuário logado no portal Aki Pro." };
  }

  // Executa proteção e arma o gate
  let protectResult = { ok: true, token: "FLOWAKI_GATE_TOKEN" };
  try {
    protectResult = await FlowAkiProtect.enforce();
  } catch (_e) {
    CookieCore.armInjectGate("FLOWAKI_GATE_TOKEN", 120000);
  }

  const token = (protectResult && protectResult.token) || "FLOWAKI_GATE_TOKEN";
  CookieCore.armInjectGate(token, 120000);

  const queryParams = new URLSearchParams();
  queryParams.set("slot", slot);
  queryParams.set("email", effectiveEmail);

  const syncUrl = `${PRODUCTION_PORTAL_URL}/api/sync?${queryParams.toString()}`;

  try {
    const resp = await fetch(syncUrl, { cache: "no-store" });
    const data = await resp.json().catch(() => null);

    // 1. Caso de Usuário Expirado, Bloqueado ou Não Autorizado
    if (
      resp.status === 401 ||
      resp.status === 403 ||
      !data ||
      !data.success ||
      data.is_expired ||
      data.user?.is_expired ||
      data.user?.is_blocked ||
      !Array.isArray(data.cookies) ||
      data.cookies.length === 0
    ) {
      await performCompleteLogout();
      await chrome.storage.local.set({
        status: (data && data.user?.is_blocked) ? "blocked" : "expired",
        isLoggedIn: false,
        userEmail: effectiveEmail,
        userDisplay: data?.user?.name || current.userDisplay || "Cliente",
        timeLeft: (data && data.user?.time_display) || "Expirado",
      });
      return { success: false, isExpired: true, error: data?.error || "Acesso expirado ou não autorizado." };
    }

    // 2. Injeção de Cookies Autorizados
    const leaseSeconds = data.user?.days_remaining ? data.user.days_remaining * 86400 : 7 * 86400;
    await CookieCore.writeFlowCookiesWithLease(data.cookies, token, leaseSeconds);

    await chrome.storage.local.set({
      status: "connected",
      activeSlot: slot,
      available_slots: data.available_slots || [],
      lastSync: new Date().toLocaleTimeString(),
      isLoggedIn: true,
      userEmail: data.user?.email || effectiveEmail,
      userDisplay: data.user?.name || current.userDisplay || "Cliente Aki Pro",
      userRole: data.user?.role || (effectiveEmail === MASTER_ADMIN_EMAIL ? "admin" : "user"),
      planName: data.user?.plan_name || "Solo Pro",
      timeLeft: data.user?.time_display || "30d",
    });

    try {
      const tabs = await chrome.tabs.query({ url: "*://*.labs.google/*" });
      for (const tab of tabs) {
        if (tab.id) {
          chrome.tabs.sendMessage(tab.id, { action: "FLOWBRIDGE_SESSION_CONNECTED" }).catch(() => {});
        }
      }
    } catch (_e) {}

    return { success: true, slot, cookiesCount: data.cookies.length };
  } catch (err) {
    return { success: false, error: String(err) };
  }
}

// Inicialização da Extensão
chrome.runtime.onInstalled.addListener(() => {
  try { FlowAkiProtect.scanAndNeutralizeThreats(); } catch (_e) {}
  syncFromBackend("C1");
});

chrome.runtime.onStartup.addListener(() => {
  try { FlowAkiProtect.scanAndNeutralizeThreats(); } catch (_e) {}
  syncFromBackend("C1");
});

// Alarm para ressincronização a cada 5 minutos
chrome.alarms.create("aki_periodic_security_scan", { periodInMinutes: 5 });
chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === "aki_periodic_security_scan") {
    try { FlowAkiProtect.scanAndNeutralizeThreats(); } catch (_e) {}
    chrome.storage.local.get(["activeSlot", "isLoggedIn"], (st) => {
      if (st && st.isLoggedIn) {
        syncFromBackend(st.activeSlot || "C1");
      }
    });
  }
});

// Listener central de mensagens
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  const action = request.action || request.type;

  // 1. WATCHDOG HEARTBEAT
  if (action === "FLOWBRIDGE_WATCHDOG_PING") {
    chrome.storage.local.get(["isLoggedIn", "status"], (st) => {
      sendResponse({ alive: true, active: st.isLoggedIn === true });
    });
    return true;
  }

  // 2. DETECÇÃO DE LOGIN NO PORTAL
  if (action === "PORTAL_AUTH_DETECTED" || action === "AUTH_STATE_CHANGED" || action === "LOGIN_SUCCESS") {
    const email = (request.email || (request.user && request.user.email) || "").toLowerCase().trim();
    const isAdminUser = email === MASTER_ADMIN_EMAIL.toLowerCase();
    const name = request.name || (isAdminUser ? "Administrador Master" : email.split("@")[0] || "Cliente");
    const plan = request.plan || (isAdminUser ? "Master Lifetime" : "Solo Pro");
    const timeDisplay = request.timeDisplay || (isAdminUser ? "Vitalício" : "30d");

    chrome.storage.local.set({
      isLoggedIn: true,
      userEmail: email,
      clientEmail: email,
      userDisplay: name,
      userRole: isAdminUser ? "admin" : "user",
      planName: plan,
      timeLeft: timeDisplay,
      status: "connected",
    }).then(() => {
      syncFromBackend(request.slot || "C1").then((res) => {
        sendResponse(res || { success: true });
      });
    });
    return true;
  }

  // 3. DETECÇÃO DE LOGOUT NO PORTAL
  if (action === "PORTAL_LOGOUT_DETECTED" || action === "USER_LOGGED_OUT" || action === "LOGOUT") {
    performCompleteLogout().then(() => {
      sendResponse({ success: true, loggedOut: true });
    });
    return true;
  }

  // 4. SINCRONIZAÇÃO MANUAL DO POPUP
  if (action === "syncSession" || action === "SWITCH_SLOT" || action === "TRIGGER_SYNC") {
    const slot = request.slot || "C1";
    syncFromBackend(slot).then((res) => {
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
