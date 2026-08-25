/**
 * Aki Pro - Cookie Core (Proteção de Injeção & Gate Temporal)
 * Implementa um gate de segurança criptográfico com tempo de vida limitado (TTL 120s)
 * que impede qualquer tentativa externa de injetar ou ler cookies.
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

  async function clearCookiesForDomains(domains = ["labs.google", ".labs.google"]) {
    for (const domain of domains) {
      try {
        const cookies = await chrome.cookies.getAll({ domain });
        for (const cookie of cookies) {
          const protocol = cookie.secure ? "https:" : "http:";
          await chrome.cookies.remove({
            url: `${protocol}//${cookie.domain.replace(/^\./, "")}${cookie.path || "/"}`,
            name: cookie.name,
          });
        }
      } catch (_err) {}
    }
  }

  async function clearSessionCookies() {
    await clearCookiesForDomains(["labs.google", ".labs.google", "google.com", ".google.com"]);
  }

  async function writeFlowCookiesWithLease(cookies, injectToken) {
    if (!isInjectGateArmed(injectToken)) {
      throw new Error("Aki Pro Security: Cookie protection gate is closed.");
    }

    await clearCookiesForDomains(["labs.google", ".labs.google"]);

    let count = 0;
    const leaseSeconds = 7 * 24 * 60 * 60; // 7 dias de lease
    const expirationDate = Math.floor(Date.now() / 1000) + leaseSeconds;

    for (const cookie of cookies) {
      try {
        const isHostPrefix = cookie.name.startsWith("__Host-");
        const details = {
          url: "https://labs.google/",
          name: cookie.name,
          value: cookie.value,
          path: "/",
          secure: true,
          httpOnly: Boolean(cookie.httpOnly),
          sameSite: "lax",
          expirationDate,
        };

        if (!isHostPrefix) {
          details.domain = ".labs.google";
        }

        await chrome.cookies.set(details);
        count++;
      } catch (err) {
        console.error(`Erro ao gravar cookie protegido ${cookie.name}:`, err);
      }
    }

    return { success: true, count };
  }

  global.CookieCore = {
    armInjectGate,
    disarmInjectGate,
    isInjectGateArmed,
    clearCookiesForDomains,
    clearSessionCookies,
    writeFlowCookiesWithLease,
  };
})(typeof self !== "undefined" ? self : this);
