/**
 * Aki Pro - Background Service Worker
 * Gerencia a injeção segura de cookies do Google Flow isoladamente em segundo plano
 * e exibe a identidade e tempo de expiração do cliente autenticado no nosso sistema.
 */

const DEFAULT_PORTAL_URL = "http://localhost:8080";
const PRODUCTION_PORTAL_URL = "https://flowaki.lovable.app";
const FLOW_HOME_URL = "https://labs.google/fx/tools/flow";

// Cookies padrão da conta Google Ultra
const DEFAULT_ACTIVE_COOKIES = [
  {
    name: "__Host-next-auth.csrf-token",
    value: "042fbc631dd5d0876f2393a3aaf5c7f449fb95013959cbea0c1a3c30503775f6%7C3e947e71729df43339623a92424b4e7a3b080f0b735738504fbf92c821970db8",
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
    value: "eyJhbGciOiJkaXIiLCJlbmMiOiJBMjU2R0NNIn0..5mSkBGxG5J9179qd.Wl5EkcNYoOxTEZAX6NuqoMb_CWwUj0DvwVF0bJJ4kSIW7tKlhRooTRmXI_Isj1yLMGwfMnlxnuGCh85ipsX8NSfDJRQ8twRw8TUfClk1b9ZTZoQ12rBCgk5QWGFCgvoMn_8sg9pRyOUS6bJTJRb0csDqEBmI8x_vZBVBskqWYSPpIbVaZmZ9F_lho14zehtCMbNCbh9qdqEuxhfBwvkpaMGD_V1yzftTFHJSoTuPcvGr2YORRKUfSGLeqPkKkRckxfOmTLXYQmduxYYPtH3n4WrlSLE00P0TAwfHGpGBsiMwHzT71hACHikyeWhqgxGqhaFN1yRYDW5s3g-tbXT5sIb4M4ZkFgVDRhOsME1SWylSdQLjyjGt2IBG-2MgT5dKNdWjYyD4TRDkViiD-CQrHO4ZI9Fo0l1G3mBo1rH86e1sD0pPC_KHpxDXvRybJeKS2Dq65S-goeJO-i-6H5xvDHG8eMTVQyKbgcJBGvg7e45qoBa7HDe_OzOwazAUrZgFxFofVgPFh_nKySC1zxe9QtOTgyc1ZUN-b2_1AaPc3O0wUQsFbm1tAqLBSEx4wqvq1SNNWPDXFWG9dhCmAocjJhUGHi4LQhBF5HhFnvsanGMjQp4G5PD9yWPl1XBAXzEcXbVuXzBh4l1BsRX6WPktdV0KDcytZ77NkgaqcHPOcxhLPMlYk-vmZNzFD4IJkqk--7hBYmSKYrX1wE6urCjgusX8RCGY8JmxV4fvt4g9rGAS5vvwzIN7kvJNZ4SbCUcx2vO8CviNWAL9I93n-86ccseRIR5CMwSt7wLV8Hq9bb0WTal9wH_g_8xs2Sbkh1PVWlJ3FUtsPQGzJH9AZpgtO30wKwBUNLrg8PS1HlKvkX5tGppwTy3yZxFbSEh1zV5K4YJHDDmGvfF6ZgdVevTj73nyFeKwNcPSfWr29H8Ol_e0sI-HSSWOgvXWY55m8hTrO2BJmN__8fjH77MF1lJGhJtSPZqHJxlGD378n0tHCkmCQjY.iNY3Gms2ECu-XXhc2P7RVA",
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

// Sincroniza do Backend com a identidade do cliente logado
async function syncFromBackend(slot = "C1") {
  const current = await chrome.storage.local.get(["clientEmail"]);
  const clientEmail = current.clientEmail || "bibliainanime@gmail.com";

  const urlsToTry = [DEFAULT_PORTAL_URL, PRODUCTION_PORTAL_URL];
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

          // Atualiza dados da identidade do CLIENTE no storage
          if (data.user) {
            await chrome.storage.local.set({
              accountName: data.user.name || "Maicon",
              userEmail: data.user.email || clientEmail,
              planName: data.user.plan_name || "Solo Pro",
              timeDisplay: data.user.time_display || "30d 0h 00m",
              daysRemaining: data.user.days_remaining || 30,
              status: "connected",
              activeSlot: slot,
            });
          }

          return await injectSessionCookies(cookies, slot);
        }
      }
    } catch (_e) {}
  }

  // Fallback offline
  const cached = await chrome.storage.local.get(["slotCookieCache"]);
  const slotList = cached.slotCookieCache && cached.slotCookieCache[slot];
  if (Array.isArray(slotList) && slotList.length > 0) {
    return await injectSessionCookies(slotList, slot);
  }

  return await injectSessionCookies(DEFAULT_ACTIVE_COOKIES, slot);
}

// Recarrega abas do Google Flow para aplicar cookies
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
  const action = request.action || request.type;

  // 1. Atualização de login vinda do Portal
  if (action === "PORTAL_AUTH_DETECTED") {
    (async () => {
      const { name, email, plan, days, timeDisplay } = request;
      await chrome.storage.local.set({
        accountName: name || "Maicon",
        userEmail: email,
        clientEmail: email,
        planName: plan || "Solo Pro",
        daysRemaining: days || 30,
        timeDisplay: timeDisplay || `${days || 30}d 0h 00m`,
        status: "connected",
      });
      await syncFromBackend("C1");
      sendResponse({ success: true });
    })();
    return true;
  }

  // 2. Abrir Flow Workspace
  if (action === "OPEN_FLOW_WORKSPACE") {
    (async () => {
      const slot = request.slot || "C1";
      await syncFromBackend(slot);
      await chrome.tabs.create({ url: FLOW_HOME_URL, active: true });
      sendResponse({ success: true });
    })();
    return true;
  }

  // 3. Sincronizar Agora (Sync now)
  if (action === "SYNC_NOW") {
    (async () => {
      const slot = request.slot || "C1";
      const result = await syncFromBackend(slot);
      await refreshFlowTabs();
      sendResponse({
        success: true,
        count: result.count,
        status: "connected",
        message: `Connected · ${slot}`,
      });
    })();
    return true;
  }

  // 4. Trocar Slot (C1..C5)
  if (action === "SWITCH_SLOT") {
    (async () => {
      const targetSlot = (request.slot || "C1").toUpperCase();
      const result = await syncFromBackend(targetSlot);
      await refreshFlowTabs();
      sendResponse({ success: true, slot: targetSlot, count: result.count });
    })();
    return true;
  }

  // 5. Abrir Dashboard
  if (action === "OPEN_DASHBOARD") {
    (async () => {
      await chrome.tabs.create({ url: `${DEFAULT_PORTAL_URL}/` });
      sendResponse({ success: true });
    })();
    return true;
  }

  // 6. Consultar Status Geral (Identidade do Cliente)
  if (action === "GET_STATUS") {
    (async () => {
      const data = await chrome.storage.local.get([
        "status",
        "activeSlot",
        "accountName",
        "userEmail",
        "planName",
        "timeDisplay",
        "daysRemaining",
      ]);

      sendResponse({
        status: data.status || "connected",
        activeSlot: data.activeSlot || "C1",
        accountName: data.accountName || "Maicon",
        userEmail: data.userEmail || "bibliainanime@gmail.com",
        planName: data.planName || "Solo Pro",
        timeDisplay: data.timeDisplay || "30d 0h 00m",
        daysRemaining: data.daysRemaining || 30,
      });
    })();
    return true;
  }

  // 7. Watchdog ping
  if (action === "WATCHDOG_PING") {
    sendResponse({ ok: true, alive: true, timestamp: Date.now() });
    return true;
  }
});

// Auto-inicialização
chrome.runtime.onInstalled.addListener(async () => {
  await chrome.storage.local.set({
    accountName: "Maicon",
    userEmail: "bibliainanime@gmail.com",
    clientEmail: "bibliainanime@gmail.com",
    planName: "Solo Pro",
    timeDisplay: "30d 0h 00m",
    daysRemaining: 30,
    status: "connected",
    activeSlot: "C1",
  });
  await injectSessionCookies(DEFAULT_ACTIVE_COOKIES, "C1");
});
