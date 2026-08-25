/**
 * Aki Pro - Portal Bridge
 * Sincroniza a identidade do cliente ou administrador autenticado em https://flowaki.lovable.app com a extensão.
 */
(function () {
  "use strict";

  const origin = window.location.origin;
  const MASTER_ADMIN_EMAIL = "akiconvertemarketing@gmail.com";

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
      const email = (bridge.getAttribute("data-email") || "").toLowerCase().trim();
      const isAdmin = email === MASTER_ADMIN_EMAIL.toLowerCase();

      const name = bridge.getAttribute("data-name") || (isAdmin ? "Administrador Master" : "Cliente Aki Pro");
      const plan = isAdmin ? "Master Lifetime" : (bridge.getAttribute("data-plan") || "Solo Pro");
      const days = isAdmin ? 3650 : (Number(bridge.getAttribute("data-days")) || 30);
      const timeDisplay = isAdmin ? "Vitalício" : (bridge.getAttribute("data-time-display") || `${days}d 0h 00m`);

      if (isLoggedIn && email.includes("@")) {
        safeSend("PORTAL_AUTH_DETECTED", {
          isLoggedIn: true,
          name,
          email,
          plan,
          days,
          timeDisplay,
          role: isAdmin ? "admin" : "user",
          origin,
        });
        return;
      }
    }

    // 2. Consulta direta ao Supabase Auth via localStorage
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i) || "";
        if (key.includes("supabase.auth.token") || key.includes("sb-") && key.includes("-auth-token")) {
          const raw = localStorage.getItem(key);
          if (raw) {
            const parsed = JSON.parse(raw);
            const user = parsed?.user || parsed?.currentSession?.user;
            if (user?.email) {
              const email = user.email.toLowerCase().trim();
              const isAdmin = email === MASTER_ADMIN_EMAIL.toLowerCase();
              safeSend("PORTAL_AUTH_DETECTED", {
                isLoggedIn: true,
                name: isAdmin ? "Administrador Master" : (user.user_metadata?.name || "Cliente"),
                email,
                plan: isAdmin ? "Master Lifetime" : "Solo Pro",
                days: isAdmin ? 3650 : 30,
                timeDisplay: isAdmin ? "Vitalício" : "30d 0h 00m",
                role: isAdmin ? "admin" : "user",
                origin,
              });
              return;
            }
          }
        }
      }
    } catch (_e) {}

    // 3. Consulta ao endpoint /api/me
    try {
      const resp = await fetch("/api/me").catch(() => null);
      if (resp && resp.ok) {
        const user = await resp.json();
        if (user && user.email) {
          const email = user.email.toLowerCase().trim();
          const isAdmin = email === MASTER_ADMIN_EMAIL.toLowerCase();
          safeSend("PORTAL_AUTH_DETECTED", {
            isLoggedIn: true,
            name: user.name || (isAdmin ? "Administrador Master" : "Cliente"),
            email,
            plan: isAdmin ? "Master Lifetime" : (user.plan_name || "Solo Pro"),
            days: isAdmin ? 3650 : (user.days_remaining || 30),
            timeDisplay: isAdmin ? "Vitalício" : (user.time_display || "30d 0h 00m"),
            role: isAdmin ? "admin" : "user",
            origin,
          });
          return;
        }
      }
    } catch (_e) {}
  }

  // Executa verificação inicial e periódica
  detectPortalAuth();
  setInterval(detectPortalAuth, 10000);
})();
