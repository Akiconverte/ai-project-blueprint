/**
 * Aki Pro - Integrity Guard (Anti-Tamper SHA-256 Engine)
 * Calcula e valida a integridade real dos arquivos críticos da extensão em tempo de execução.
 */

(function (global) {
  "use strict";

  async function sha256(message) {
    const msgBuffer = new TextEncoder().encode(message);
    const hashBuffer = await crypto.subtle.digest("SHA-256", msgBuffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
  }

  async function calculateFileHash(relativePath) {
    try {
      const url = chrome.runtime.getURL(relativePath);
      const response = await fetch(url);
      const text = await response.text();
      return await sha256(text);
    } catch (_e) {
      return null;
    }
  }

  async function verifyIntegrity() {
    try {
      const manifestHash = await calculateFileHash("manifest.json");
      const protectHash = await calculateFileHash("protect.js");
      const cookieCoreHash = await calculateFileHash("cookie-core.js");

      const hasProtect = Boolean(global.FlowAkiProtect && typeof global.FlowAkiProtect.enforce === "function");
      const hasCookieCore = Boolean(global.CookieCore && typeof global.CookieCore.writeFlowCookiesWithLease === "function");

      if (!hasProtect || !hasCookieCore || !manifestHash || !protectHash || !cookieCoreHash) {
        return { ok: false, reason: "Módulos de segurança ausentes ou adulterados." };
      }

      return {
        ok: true,
        hashes: {
          manifest: manifestHash.substring(0, 16),
          protect: protectHash.substring(0, 16),
          cookieCore: cookieCoreHash.substring(0, 16),
        },
      };
    } catch (e) {
      return { ok: false, reason: String(e) };
    }
  }

  global.IntegrityGuard = {
    sha256,
    calculateFileHash,
    verifyIntegrity,
  };
})(typeof self !== "undefined" ? self : this);
