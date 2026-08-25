/**
 * Aki Pro - Portal Bridge
 * Sincroniza a identidade do cliente autenticado no Dashboard com a extensão.
 */
(function () {
  "use strict";

  const origin = window.location.origin;

  function safeSend(action, payload, onResult) {
    try {
      if (!chrome.runtime || !chrome.runtime.id) return;
      chrome.runtime.sendMessage({ action, ...(payload || {}) }, (res) => {
        const err = chrome.runtime.lastError;
        if (err || !res) {
          if (typeof onResult === "function") onResult(null);
          return;
        }
        if (typeof onResult === "function") onResult(res);
      });
    } catch (_error) {
      if (typeof onResult === "function") onResult(null);
    }
  }

  // Detecta autenticação no portal
  async function detectPortalAuth() {
    // 1. Elemento Bridge no DOM
    const bridge = document.getElementById("flowdoverz-auth-bridge") || document.getElementById("aki-auth-bridge");
    if (bridge) {
      const isLoggedIn = bridge.getAttribute("data-logged-in") === "1";
      const name = bridge.getAttribute("data-name") || "Cliente Aki Pro";
      const email = bridge.getAttribute("data-email") || "";
      const plan = bridge.getAttribute("data-plan") || "Solo Pro";
      const days = Number(bridge.getAttribute("data-days")) || 30;
      const timeDisplay = bridge.getAttribute("data-time-display") || `${days}d 0h 00m`;

      if (isLoggedIn && email.includes("@")) {
        safeSend("PORTAL_AUTH_DETECTED", {
          isLoggedIn: true,
          name,
          email,
          plan,
          days,
          timeDisplay,
          origin,
        });
        return;
      }
    }

    // 2. Consulta direta ao endpoint /api/me
    try {
      const resp = await fetch("/api/me").catch(() => null);
      if (resp && resp.ok) {
        const user = await resp.json();
        if (user && user.email) {
          safeSend("PORTAL_AUTH_DETECTED", {
            isLoggedIn: true,
            name: user.name || "Cliente",
            email: user.email,
            plan: user.plan_name || "Solo Pro",
            days: user.days_remaining || 30,
            timeDisplay: user.time_display || "30d 0h 00m",
            origin,
          });
          return;
        }
      }
    } catch (_e) {}

    // 3. Fallback localStorage
    try {
      const raw = localStorage.getItem("flowdoverz_session") || localStorage.getItem("aki_session");
      if (raw) {
        const session = JSON.parse(raw);
        if (session && session.email) {
          safeSend("PORTAL_AUTH_DETECTED", {
            isLoggedIn: true,
            name: session.name || "Cliente",
            email: session.email,
            plan: session.plan || "Solo Pro",
            days: session.days || 30,
            timeDisplay: `${session.days || 30}d 0h 00m`,
            origin,
          });
        }
      }
    } catch (_error) {}
  }

  // Executa verificação inicial e periódica
  detectPortalAuth();
  setInterval(detectPortalAuth, 10000);
})();
