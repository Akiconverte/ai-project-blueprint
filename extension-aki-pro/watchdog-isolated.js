/**
 * Aki Pro - Isolated Watchdog & Active Session Enforcer
 * Roda no contexto isolado de labs.google.
 */

(function () {
  "use strict";

  if (!/labs\.google/i.test(location.hostname)) return;

  function triggerDisconnection() {
    try {
      sessionStorage.clear();
      localStorage.removeItem("next-auth.session-token");
      localStorage.removeItem("__Secure-next-auth.session-token");
    } catch (_e) {}
  }

  // Listener para forçar logout vindo explicitamente do background
  try {
    if (chrome.runtime && chrome.runtime.onMessage) {
      chrome.runtime.onMessage.addListener((msg) => {
        if (msg && (msg.action === "FLOWBRIDGE_FORCE_LOGOUT" || msg.action === "USER_LOGGED_OUT")) {
          triggerDisconnection();
        }
      });
    }
  } catch (_e) {}

  window.addEventListener("FLOWBRIDGE_FORCE_LOGOUT", triggerDisconnection);
})();
