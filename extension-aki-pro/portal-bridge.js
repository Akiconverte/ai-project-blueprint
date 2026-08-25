/**
 * Aki Pro - Portal Bridge
 * Sincroniza em tempo real e instantâneo a identidade do usuário logado no portal (https://flowaki.lovable.app)
 * com o Service Worker da extensão Aki Pro.
 */
(function () {
  "use strict";

  const origin = window.location.origin;
  const MASTER_ADMIN_EMAIL = "akiconvertemarketing@gmail.com";

  function safeSend(action, payload, onResult) {
    try {
      if (!chrome.runtime || !chrome.runtime.id) return;
      chrome.runtime.sendMessage({ action, type: action, ...(payload || {}) }, (res) => {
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

  // Verifica estado de autenticação no portal
  async function checkAuth() {
    // 1. Elemento Bridge no DOM
    const bridge = document.getElementById("aki-auth-bridge") || document.getElementById("flowdoverz-auth-bridge");
    if (bridge) {
      const isLoggedIn = bridge.getAttribute("data-logged-in") === "1";
      const email = (bridge.getAttribute("data-email") || "").toLowerCase().trim();

      if (isLoggedIn && email.includes("@")) {
        const isAdmin = email === MASTER_ADMIN_EMAIL.toLowerCase();
        const name = bridge.getAttribute("data-name") || (isAdmin ? "Administrador Master" : email.split("@")[0]);
        const plan = isAdmin ? "Master Lifetime" : (bridge.getAttribute("data-plan") || "Solo Pro");
        const days = isAdmin ? 3650 : (Number(bridge.getAttribute("data-days")) || 30);
        const timeDisplay = isAdmin ? "Vitalício" : (bridge.getAttribute("data-time-display") || "1h 00m");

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
      } else if (bridge.getAttribute("data-logged-in") === "0") {
        safeSend("PORTAL_LOGOUT_DETECTED", { origin });
        return;
      }
    }

    // 2. Consulta direta aos tokens do Supabase no localStorage
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i) || "";
        if (key.includes("supabase") || key.includes("aki_pro_supabase_auth_token") || key.includes("auth-token")) {
          const raw = localStorage.getItem(key);
          if (raw) {
            const parsed = JSON.parse(raw);
            const user = parsed?.user || parsed?.currentSession?.user;
            if (user?.email) {
              const email = user.email.toLowerCase().trim();
              const isAdmin = email === MASTER_ADMIN_EMAIL.toLowerCase();

              safeSend("PORTAL_AUTH_DETECTED", {
                isLoggedIn: true,
                name: isAdmin ? "Administrador Master" : (user.user_metadata?.name || email.split("@")[0]),
                email,
                plan: isAdmin ? "Master Lifetime" : "Solo Pro",
                days: isAdmin ? 3650 : 30,
                timeDisplay: isAdmin ? "Vitalício" : "1h 00m",
                role: isAdmin ? "admin" : "user",
                origin,
              });
              return;
            }
          }
        }
      }
    } catch (_e) {}

    // 3. Se estiver na tela /auth sem login ativo
    if (window.location.pathname.startsWith("/auth")) {
      safeSend("PORTAL_LOGOUT_DETECTED", { origin });
    }
  }

  // Listener para eventos de login/logout em tempo real
  window.addEventListener("AKI_AUTH_CHANGED", (evt) => {
    if (evt.detail && evt.detail.isLoggedIn) {
      checkAuth();
    } else {
      safeSend("PORTAL_LOGOUT_DETECTED", { origin });
    }
  });

  window.addEventListener("storage", checkAuth);

  checkAuth();
  setInterval(checkAuth, 1000);
})();
