/**
 * Aki Pro - Isolated Watchdog & Active Session Enforcer
 * Roda no contexto isolado de labs.google.
 * - Mantém um heartbeat constante (250ms) com a extensão Aki Pro.
 * - Inclui período de carência de inicialização (4s) para aguardar o despertar do Service Worker.
 * - Se a extensão for DESINSTALADA, DESATIVADA ou sofrer LOGOUT:
 *   1. Seta a flag persistente __flow_ext_disconnected__ = 1.
 *   2. Notifica o persistent_lock.js para projetar o overlay de bloqueio.
 *   3. Limpa o storage local do cliente.
 */

(function () {
  "use strict";

  if (!/labs\.google/i.test(location.hostname)) return;

  const PING_INTERVAL_MS = 250;
  const MAX_CONSECUTIVE_FAILURES = 16; // ~4 segundos de tolerância para cold-start do SW
  const GRACE_PERIOD_MS = 3500; // 3.5 segundos iniciais de carência

  let consecutiveFailures = 0;
  let isKilled = false;
  let startTime = Date.now();

  function triggerDisconnection() {
    // Não desconecta durante o período de carência inicial
    if (Date.now() - startTime < GRACE_PERIOD_MS) return;
    if (isKilled) return;
    isKilled = true;

    try {
      localStorage.setItem("__flow_ext_disconnected__", "1");
      sessionStorage.setItem("__flow_ext_disconnected__", "1");

      sessionStorage.clear();
      localStorage.removeItem("next-auth.session-token");
      localStorage.removeItem("__Secure-next-auth.session-token");
    } catch (_e) {}

    window.dispatchEvent(new CustomEvent("FLOWBRIDGE_FORCE_LOGOUT"));
  }

  function pingBackground() {
    if (isKilled) return;

    try {
      if (!chrome.runtime || !chrome.runtime.id) {
        triggerDisconnection();
        return;
      }

      chrome.runtime.sendMessage({ action: "FLOWBRIDGE_WATCHDOG_PING" }, (res) => {
        const lastErr = chrome.runtime.lastError;
        if (lastErr || !res || res.alive !== true || res.kill === true) {
          consecutiveFailures++;
          if (consecutiveFailures >= MAX_CONSECUTIVE_FAILURES) {
            triggerDisconnection();
          }
        } else {
          consecutiveFailures = 0;
        }
      });
    } catch (_err) {
      consecutiveFailures++;
      if (consecutiveFailures >= MAX_CONSECUTIVE_FAILURES) {
        triggerDisconnection();
      }
    }
  }

  // Listener para forçar logout vindo do background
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

  setInterval(pingBackground, PING_INTERVAL_MS);
})();
