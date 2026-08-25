/**
 * Aki Pro - Isolated Watchdog
 * Roda no contexto isolado de labs.google.
 * Mantém um heartbeat constante (250ms) com o Service Worker da extensão Aki Pro.
 * Se a extensão for desativada, removida ou sofrer crash por mais de 2s,
 * aciona a expurgação e recarregamento imediato da página.
 */

(function () {
  "use strict";

  if (!/labs\.google/i.test(location.hostname)) return;

  const PING_INTERVAL_MS = 250;
  const MAX_CONSECUTIVE_FAILURES = 8; // ~2 segundos sem resposta

  let consecutiveFailures = 0;
  let isKilled = false;

  function signalDisconnected() {
    if (isKilled) return;
    isKilled = true;

    try {
      // Dispara evento de desligamento forçado
      window.dispatchEvent(new CustomEvent("FLOWBRIDGE_FORCE_LOGOUT"));
      // Recarrega a página para limpar o estado de login
      location.reload();
    } catch (_e) {
      location.href = "https://labs.google/";
    }
  }

  function pingBackground() {
    if (isKilled) return;

    try {
      if (!chrome.runtime || !chrome.runtime.id) {
        signalDisconnected();
        return;
      }

      chrome.runtime.sendMessage({ action: "FLOWBRIDGE_WATCHDOG_PING" }, (res) => {
        const lastErr = chrome.runtime.lastError;
        if (lastErr || !res || res.alive !== true || res.kill === true) {
          consecutiveFailures++;
          if (consecutiveFailures >= MAX_CONSECUTIVE_FAILURES) {
            signalDisconnected();
          }
        } else {
          consecutiveFailures = 0;
        }
      });
    } catch (_err) {
      consecutiveFailures++;
      if (consecutiveFailures >= MAX_CONSECUTIVE_FAILURES) {
        signalDisconnected();
      }
    }
  }

  // Listener para forçar logout vindo do background
  chrome.runtime.onMessage.addListener((msg) => {
    if (msg && msg.action === "FLOWBRIDGE_FORCE_LOGOUT") {
      signalDisconnected();
    }
  });

  setInterval(pingBackground, PING_INTERVAL_MS);
})();
