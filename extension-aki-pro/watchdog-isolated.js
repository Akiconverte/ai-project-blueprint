/**
 * Aki Pro - Isolated Watchdog & Active Session Enforcer
 * Roda no contexto isolado de labs.google.
 * Mantém heartbeat ativo com o watchdog-main.js e monitora desconexões.
 */
(function () {
  "use strict";

  if (!/labs\.google/i.test(location.hostname)) return;

  const HEARTBEAT_TYPE = "FLOWBRIDGE_EXTENSION_HEARTBEAT";
  const DISCONNECTED_TYPE = "FLOWBRIDGE_EXTENSION_DISCONNECTED";
  const HEARTBEAT_INTERVAL_MS = 2000;

  function sendHeartbeatToMain() {
    try {
      window.postMessage({ type: HEARTBEAT_TYPE, timestamp: Date.now() }, "*");
    } catch (_e) {}
  }

  function triggerDisconnection() {
    try {
      window.postMessage({ type: DISCONNECTED_TYPE, timestamp: Date.now() }, "*");
      sessionStorage.clear();
      localStorage.removeItem("next-auth.session-token");
      localStorage.removeItem("__Secure-next-auth.session-token");
      localStorage.setItem("__flow_ext_disconnected__", "1");
    } catch (_e) {}
  }

  // Envia heartbeat inicial imediatamente
  sendHeartbeatToMain();

  // Ping contínuo com o background para confirmar que a extensão está viva
  setInterval(() => {
    try {
      if (chrome.runtime && chrome.runtime.sendMessage) {
        chrome.runtime.sendMessage({ action: "FLOWBRIDGE_WATCHDOG_PING" }, (res) => {
          if (chrome.runtime.lastError || !res || res.status === "disconnected") {
            // Background não respondeu ou reportou desconexão
            triggerDisconnection();
          } else {
            sendHeartbeatToMain();
          }
        });
      } else {
        triggerDisconnection();
      }
    } catch (_e) {
      triggerDisconnection();
    }
  }, HEARTBEAT_INTERVAL_MS);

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
