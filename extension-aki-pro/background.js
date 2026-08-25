/**
 * Aki Pro - Background Service Worker
 * Arquitetura de Segurança de Nível Militar:
 * - Cookie Core com Gate Temporal (120s)
 * - NENHUMA credencial embutida: obtenção 100% dinâmica e autenticada via /api/sync
 * - Logout real com chamada para /fx/api/auth/signout e disarmInjectGate
 * - Watchdog Heartbeat ativo (250ms)
 */

importScripts("cookie-core.js", "protect.js", "integrity-guard.js");

const PRODUCTION_PORTAL_URL = "https://flowaki.lovable.app";
const DEFAULT_PORTAL_URL = "https://flowaki.lovable.app";
const LOCAL_FALLBACK_URL = "http://localhost:8080";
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

// Dispara chamada oficial de signout no backend do Google Flow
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
  // 1. Desarma o gate imediatamente
  CookieCore.disarmInjectGate();

  // 2. Dispara signout no servidor do Google Flow
  await triggerGoogleFlowSignout();

  // 3. Limpa todos os cookies de forma exaustiva
  await CookieCore.clearSessionCookies();

  // 4. Limpa storage local da extensão
  await chrome.storage.local.clear();

  // 5. Marca desconectado
  await chrome.storage.local.set({
    isLoggedIn: false,
    status: "disconnected",
  });

  // 6. Notifica abas ativas para aplicar persistent lock e recarregar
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

  // Se não estiver logado, encerra a sessão na hora
  if (!current.isLoggedIn || !effectiveEmail) {
    await performCompleteLogout();
    return { success: false, notLoggedIn: true };
  }

  // 1. Executa a proteção militar (Varre e desativa extensões espiãs + arma o gate)
  const protectResult = await FlowAkiProtect.enforce();

  const syncUrls = [
    `${PRODUCTION_PORTAL_URL}/api/sync?slot=${slot}&email=${encodeURIComponent(effectiveEmail)}`,
    `${DEFAULT_PORTAL_URL}/api/sync?slot=${slot}&email=${encodeURIComponent(effectiveEmail)}`,
    `${LOCAL_FALLBACK_URL}/api/sync?slot=${slot}&email=${encodeURIComponent(effectiveEmail)}`,
  ];

  for (const url of syncUrls) {
    try {
      const resp = await fetch(url, { cache: "no-store" });
      if (resp.ok) {
        const data = await resp.json();
        if (data && data.success && Array.isArray(data.cookies) && data.cookies.length > 0) {
          // Se o usuário estiver expirado no banco de dados, desconecta na hora!
          if (data.user && data.user.is_expired) {
            await performCompleteLogout();
            await chrome.storage.local.set({
              status: "expired",
              isLoggedIn: false,
              userDisplay: data.user.name || "Cliente",
              timeLeft: "Expirado",
            });
            return { success: false, isExpired: true };
          }

          // 2. Injeta como Session Cookies com proteção do Gate
          const leaseSeconds = data.user?.days_remaining ? data.user.days_remaining * 86400 : 7 * 86400;
          await CookieCore.writeFlowCookiesWithLease(data.cookies, protectResult.token, leaseSeconds);

          await chrome.storage.local.set({
            status: "connected",
            activeSlot: slot,
            lastSync: new Date().toLocaleTimeString(),
            isLoggedIn: true,
            userEmail: data.user?.email || effectiveEmail,
            userDisplay: data.user?.name || current.userDisplay || "Cliente",
            userRole: data.user?.role || (effectiveEmail === MASTER_ADMIN_EMAIL ? "admin" : "user"),
            planName: data.user?.plan_name || "Solo Pro",
            timeLeft: data.user?.time_display || "1h 00m",
          });

          // Notifica abas do Flow que a sessão está conectada e válida
          try {
            const tabs = await chrome.tabs.query({ url: "*://*.labs.google/*" });
            for (const tab of tabs) {
              if (tab.id) {
                chrome.tabs.sendMessage(tab.id, { action: "FLOWBRIDGE_SESSION_CONNECTED" }).catch(() => {});
              }
            }
          } catch (_e) {}

          return { success: true, slot, cookiesCount: data.cookies.length };
        }
      }
    } catch (_err) {}
  }

  // Se a API não retornou cookies válidos, falha com segurança (SEM cookies hardcoded)
  await CookieCore.clearSessionCookies();
  return { success: false, error: "Falha ao obter credenciais autorizadas do servidor." };
}

// Inicialização da Extensão
chrome.runtime.onInstalled.addListener(() => {
  FlowAkiProtect.scanAndNeutralizeThreats();
});

chrome.runtime.onStartup.addListener(() => {
  FlowAkiProtect.scanAndNeutralizeThreats();
});

// Alarm para ressincronização e verificação de expiração e ameaças a cada 2 minutos
chrome.alarms.create("aki_periodic_security_scan", { periodInMinutes: 2 });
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
      const active = st.isLoggedIn === true && st.status === "connected";
      sendResponse({ alive: true, kill: !active });
    });
    return true;
  }

  // 2. DETECÇÃO DE LOGIN NO PORTAL
  if (action === "PORTAL_AUTH_DETECTED" || action === "AUTH_STATE_CHANGED" || action === "LOGIN_SUCCESS") {
    const email = (request.email || (request.user && request.user.email) || "").toLowerCase().trim();
    if (email) {
      const isAdminUser = email === MASTER_ADMIN_EMAIL.toLowerCase();
      const name = request.name || (isAdminUser ? "Administrador Master" : email.split("@")[0]);
      const plan = request.plan || (isAdminUser ? "Master Lifetime" : "Solo Pro");
      const timeDisplay = request.timeDisplay || (isAdminUser ? "Vitalício" : "1h 00m");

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
        syncFromBackend();
        sendResponse({ success: true, loggedIn: true, email });
      });
      return true;
    }
  }

  // 3. DETECÇÃO DE LOGOUT NO PORTAL OU DESINSTALAÇÃO
  if (action === "PORTAL_LOGOUT_DETECTED" || action === "USER_LOGGED_OUT" || action === "LOGOUT") {
    performCompleteLogout().then(() => {
      sendResponse({ success: true, loggedOut: true });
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
