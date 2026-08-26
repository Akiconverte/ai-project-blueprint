/**
 * Aki Pro - Portal Bridge
 * Sincroniza em tempo real a identidade do usuário logado no portal oficial (https://flowaki.lovable.app)
 * com o Service Worker da extensão Aki Pro.
 */
(function () {
  "use strict";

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

  // Verifica estado de autenticação no portal oficial
  function checkAuth() {
    const pathname = window.location.pathname.toLowerCase();

    // 1. Se estiver na página de login ou auth, o usuário está DESLOGADO
    if (pathname.startsWith("/login") || pathname.startsWith("/auth") || pathname.startsWith("/signin")) {
      safeSend("PORTAL_LOGOUT_DETECTED", { origin: window.location.origin });
      return;
    }

    // 2. Elemento Bridge no DOM do portal oficial
    const bridge = document.getElementById("aki-auth-bridge");
    if (bridge) {
      const isLoggedIn = bridge.getAttribute("data-logged-in") === "1";
      const email = (bridge.getAttribute("data-email") || "").toLowerCase().trim();

      if (isLoggedIn && email.includes("@")) {
        const isAdmin = email === MASTER_ADMIN_EMAIL.toLowerCase();
        const name = bridge.getAttribute("data-name") || (isAdmin ? "Administrador Master" : email.split("@")[0]);
        const plan = isAdmin ? "Master Lifetime" : (bridge.getAttribute("data-plan") || "Solo Pro");
        const days = isAdmin ? 3650 : (Number(bridge.getAttribute("data-days")) || 30);
        const timeDisplay = isAdmin ? "Vitalício" : (bridge.getAttribute("data-time-display") || "30d");

        safeSend("PORTAL_AUTH_DETECTED", {
          isLoggedIn: true,
          name,
          email,
          plan,
          days,
          timeDisplay,
          role: isAdmin ? "admin" : "user",
          origin: window.location.origin,
        });
        return;
      } else {
        safeSend("PORTAL_LOGOUT_DETECTED", { origin: window.location.origin });
        return;
      }
    }

    // 3. Consulta tokens ativos do Supabase no localStorage (apenas em rotas autenticadas)
    try {
      let foundValidSession = false;
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i) || "";
        if (key.includes("supabase") || key.includes("aki_pro_supabase_auth_token") || key.includes("auth-token")) {
          const raw = localStorage.getItem(key);
          if (raw) {
            const parsed = JSON.parse(raw);
            const user = parsed?.user || parsed?.currentSession?.user;
            const expiresAt = parsed?.expires_at || parsed?.currentSession?.expires_at;

            // Se o token existe e não está expirado
            if (user?.email && (!expiresAt || expiresAt * 1000 > Date.now())) {
              const email = user.email.toLowerCase().trim();
              const isAdmin = email === MASTER_ADMIN_EMAIL.toLowerCase();
              foundValidSession = true;

              safeSend("PORTAL_AUTH_DETECTED", {
                isLoggedIn: true,
                name: isAdmin ? "Administrador Master" : (user.user_metadata?.name || email.split("@")[0]),
                email,
                plan: isAdmin ? "Master Lifetime" : "Solo Pro",
                days: isAdmin ? 3650 : 30,
                timeDisplay: isAdmin ? "Vitalício" : "30d",
                role: isAdmin ? "admin" : "user",
                origin: window.location.origin,
              });
              return;
            }
          }
        }
      }

      if (!foundValidSession) {
        safeSend("PORTAL_LOGOUT_DETECTED", { origin: window.location.origin });
      }
    } catch (_e) {
      safeSend("PORTAL_LOGOUT_DETECTED", { origin: window.location.origin });
    }
  }

  // Listener para eventos disparados pela aplicação React
  window.addEventListener("message", (evt) => {
    if (!evt.data) return;
    if (evt.data.type === "FLOWAKI_LAUNCH_FLOW" || evt.data.type === "FLOWAKI_INJECT_COOKIES") {
      safeSend("syncSession", { slot: evt.data.slot || "C1" }, () => {});
    }
    if (evt.data.type === "PORTAL_LOGOUT_DETECTED" || evt.data.type === "USER_LOGGED_OUT") {
      safeSend("PORTAL_LOGOUT_DETECTED", { origin: window.location.origin });
    }
  });

  window.addEventListener("AKI_AUTH_CHANGED", (evt) => {
    if (evt.detail && evt.detail.isLoggedIn) {
      checkAuth();
    } else {
      safeSend("PORTAL_LOGOUT_DETECTED", { origin: window.location.origin });
    }
  });

  window.addEventListener("storage", checkAuth);

  checkAuth();
  setInterval(checkAuth, 1500);
})();
