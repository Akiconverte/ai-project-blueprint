/**
 * Aki Pro - Persistent Lock (Visual Locking Overlay)
 * Executado em document_start.
 * Monitora flags de desconexão e projeta uma camada preta intransponível sobre o Google Flow
 * caso o usuário deslogue, o plano expire ou a extensão seja desativada.
 */

(function () {
  "use strict";

  if (!/labs\.google/i.test(location.hostname)) return;

  const OVERLAY_ID = "aki-persistent-lock-overlay";
  const CHECK_INTERVAL_MS = 300;

  function isDisconnected() {
    try {
      const flag1 = localStorage.getItem("__flow_ext_disconnected__") === "1";
      const flag2 = localStorage.getItem("__flow_ext_removed__") === "1";
      const flag3 = sessionStorage.getItem("__flow_ext_disconnected__") === "1";
      return flag1 || flag2 || flag3;
    } catch (_e) {
      return false;
    }
  }

  function showPersistentLock() {
    if (document.getElementById(OVERLAY_ID)) return;

    const overlay = document.createElement("div");
    overlay.id = OVERLAY_ID;
    overlay.style.cssText = `
      position: fixed !important;
      inset: 0 !important;
      width: 100vw !important;
      height: 100vh !important;
      background: #030712 !important;
      z-index: 2147483647 !important;
      display: flex !important;
      flex-direction: column !important;
      align-items: center !important;
      justify-content: center !important;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important;
      color: #ffffff !important;
      padding: 24px !important;
      text-align: center !important;
      pointer-events: all !important;
    `;

    overlay.innerHTML = `
      <div style="max-width: 440px; background: #0f172a; border: 1px solid rgba(6, 182, 212, 0.3); border-radius: 16px; padding: 32px; box-shadow: 0 0 40px rgba(6, 182, 212, 0.15);">
        <div style="width: 56px; height: 56px; background: rgba(6, 182, 212, 0.15); border: 1px solid rgba(6, 182, 212, 0.35); border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto 16px auto; color: #22d3ee; font-size: 26px;">
          🔒
        </div>
        <h2 style="font-size: 20px; font-weight: 800; color: #f8fafc; margin-bottom: 8px;">Aki Pro — Sessão Encerrada</h2>
        <p style="font-size: 13px; color: #94a3b8; line-height: 1.6; margin-bottom: 24px;">
          Seu acesso ao Google Flow não está ativo. Conecte-se pelo portal Aki Pro para continuar utilizando a ferramenta com IA ilimitada.
        </p>
        <button id="btnAkiOpenPortal" style="background: linear-gradient(135deg, #06b6d4, #0891b2); color: #ffffff; border: none; border-radius: 8px; font-weight: 700; font-size: 13px; padding: 12px 24px; cursor: pointer; width: 100%; box-shadow: 0 2px 10px rgba(6, 182, 212, 0.35);">
          Fazer Login no Portal
        </button>
      </div>
    `;

    (document.body || document.documentElement).appendChild(overlay);

    const btn = document.getElementById("btnAkiOpenPortal");
    if (btn) {
      btn.addEventListener("click", () => {
        window.open("https://flowaki.lovable.app/auth", "_blank");
      });
    }
  }

  function hidePersistentLock() {
    const existing = document.getElementById(OVERLAY_ID);
    if (existing) existing.remove();
  }

  function checkLockStatus() {
    if (isDisconnected()) {
      showPersistentLock();
    } else {
      hidePersistentLock();
    }
  }

  // Listener para evento de desconexão disparado pelo watchdog ou background
  window.addEventListener("FLOWBRIDGE_FORCE_LOGOUT", () => {
    try {
      localStorage.setItem("__flow_ext_disconnected__", "1");
    } catch (_e) {}
    showPersistentLock();
  });

  // Listener para evento de conexão reestabelecida
  window.addEventListener("FLOWBRIDGE_SESSION_CONNECTED", () => {
    try {
      localStorage.removeItem("__flow_ext_disconnected__");
      localStorage.removeItem("__flow_ext_removed__");
    } catch (_e) {}
    hidePersistentLock();
  });

  try {
    if (chrome.runtime && chrome.runtime.onMessage) {
      chrome.runtime.onMessage.addListener((msg) => {
        if (msg && msg.action === "FLOWBRIDGE_FORCE_LOGOUT") {
          try {
            localStorage.setItem("__flow_ext_disconnected__", "1");
          } catch (_e) {}
          showPersistentLock();
        }
        if (msg && msg.action === "FLOWBRIDGE_SESSION_CONNECTED") {
          try {
            localStorage.removeItem("__flow_ext_disconnected__");
            localStorage.removeItem("__flow_ext_removed__");
          } catch (_e) {}
          hidePersistentLock();
        }
      });
    }
  } catch (_e) {}

  // Checagem periódica a cada 300ms
  setInterval(checkLockStatus, CHECK_INTERVAL_MS);
  document.addEventListener("DOMContentLoaded", checkLockStatus);
  checkLockStatus();
})();
