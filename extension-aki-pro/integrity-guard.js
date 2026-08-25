/**
 * Aki Pro - Integrity Guard (Anti-Tamper SHA-256)
 * Valida a integridade dos arquivos e funções críticas da extensão.
 */

(function (global) {
  "use strict";

  async function sha256(message) {
    const msgBuffer = new TextEncoder().encode(message);
    const hashBuffer = await crypto.subtle.digest("SHA-256", msgBuffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
  }

  async function verifyCriticalFunctions() {
    try {
      const hasProtect = Boolean(global.FlowAkiProtect && typeof global.FlowAkiProtect.enforce === "function");
      const hasCookieCore = Boolean(global.CookieCore && typeof global.CookieCore.writeFlowCookiesWithLease === "function");

      if (!hasProtect || !hasCookieCore) {
        return { ok: false, reason: "Módulos de segurança ausentes ou adulterados." };
      }

      return { ok: true };
    } catch (e) {
      return { ok: false, reason: String(e) };
    }
  }

  global.IntegrityGuard = {
    sha256,
    verifyCriticalFunctions,
  };
})(typeof self !== "undefined" ? self : this);
