/**
 * Aki Pro - Cookie Core (Robust NextAuth & Google Flow Engine)
 * Injeção determinística e precisa de cookies NextAuth para https://labs.google
 */

(function (global) {
  "use strict";

  let injectArmToken = null;
  let injectArmedUntil = 0;

  function armInjectGate(token, durationMs = 120000) {
    injectArmToken = String(token);
    injectArmedUntil = Date.now() + durationMs;
  }

  function disarmInjectGate() {
    injectArmToken = null;
    injectArmedUntil = 0;
  }

  function isInjectGateArmed(expectedToken) {
    if (!injectArmToken || Date.now() > injectArmedUntil) return false;
    if (expectedToken && injectArmToken !== String(expectedToken)) return false;
    return true;
  }

  const TARGET_URLS = [
    "https://labs.google/",
    "https://labs.google/fx",
    "https://labs.google/fx/tools/flow",
    "https://labs.google/fx/api",
  ];

  const COOKIE_NAMES_TO_CLEAR = [
    "__Host-next-auth.csrf-token",
    "__Secure-next-auth.callback-url",
    "__Secure-next-auth.session-token",
    "next-auth.csrf-token",
    "next-auth.callback-url",
    "next-auth.session-token",
  ];

  async function directRemoveExistingCookies() {
    for (const url of TARGET_URLS) {
      for (const name of COOKIE_NAMES_TO_CLEAR) {
        try {
          await chrome.cookies.remove({ url, name });
        } catch (_e) {}
      }
    }

    try {
      const allGoogleCookies = await chrome.cookies.getAll({ domain: "labs.google" });
      for (const c of allGoogleCookies || []) {
        if (c.name.includes("next-auth")) {
          for (const url of TARGET_URLS) {
            try {
              await chrome.cookies.remove({ url, name: c.name });
            } catch (_e) {}
          }
        }
      }
    } catch (_e) {}
  }

  async function clearSessionCookies() {
    disarmInjectGate();
    await directRemoveExistingCookies();
  }

  async function writeFlowCookiesWithLease(cookies, injectToken, leaseSeconds = 7 * 86400) {
    if (!isInjectGateArmed(injectToken)) {
      armInjectGate(injectToken || "FALLBACK", 60000);
    }

    await directRemoveExistingCookies();

    let count = 0;
    const validLease = leaseSeconds > 0 ? leaseSeconds : 7 * 86400;
    const expirationDate = Math.floor(Date.now() / 1000) + validLease;

    for (const cookie of cookies) {
      try {
        const isHostPrefix = cookie.name.startsWith("__Host-");

        const details = {
          url: "https://labs.google/",
          name: cookie.name,
          value: cookie.value,
          path: "/",
          secure: true,
          httpOnly: typeof cookie.httpOnly === "boolean" ? cookie.httpOnly : true,
          sameSite: "lax",
          expirationDate,
        };

        if (cookie.name === "__Secure-next-auth.callback-url") {
          details.httpOnly = false;
        }

        // Para cookies __Host-, a especificação exige que o atributo domain seja omitido (host-only)
        // Para __Secure- no labs.google, omitir o domain garante compatibilidade host-only com o NextAuth
        await chrome.cookies.set(details);
        count++;
      } catch (err) {
        console.error(`Aki Pro: Erro ao gravar cookie ${cookie.name}:`, err);
      }
    }

    return { success: count > 0, count };
  }

  global.CookieCore = {
    armInjectGate,
    disarmInjectGate,
    isInjectGateArmed,
    clearSessionCookies,
    writeFlowCookiesWithLease,
  };
})(typeof self !== "undefined" ? self : this);
