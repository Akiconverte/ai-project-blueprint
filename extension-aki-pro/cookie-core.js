/**
 * Aki Pro - Cookie Core (Deterministic & Robust Session Engine)
 * - Injeção direta e limpa de cookies protegidos com lease estável (7 dias)
 * - Shorten and remove de 3s acionado EXCLUSIVAMENTE durante o logout real
 * - Sem interferência de expiração durante a gravação de sessão
 */

(function (global) {
  "use strict";

  let injectArmToken = null;
  let injectArmedUntil = 0;
  let injectedCookiesRegistry = [];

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

  const TARGET_DOMAINS = ["labs.google", ".labs.google", "google.com", ".google.com"];

  // Remoção direta sem encurtamento (usada antes de reinjetar nova sessão)
  async function directRemoveExistingCookies() {
    for (const domain of ["labs.google", ".labs.google"]) {
      try {
        const cookies = await chrome.cookies.getAll({ domain });
        for (const cookie of cookies) {
          for (const baseUrl of TARGET_URLS) {
            try {
              await chrome.cookies.remove({
                url: baseUrl,
                name: cookie.name,
              });
            } catch (_e) {}
          }
        }
      } catch (_err) {}
    }
  }

  // Encurta validade para 3 segundos e remove (usado EXCLUSIVAMENTE durante LOGOUT)
  async function shortenAndRemoveCookies() {
    disarmInjectGate();

    for (const domain of TARGET_DOMAINS) {
      try {
        const cookies = await chrome.cookies.getAll({ domain });
        for (const cookie of cookies) {
          if (
            cookie.name.includes("next-auth") ||
            cookie.name.includes("session") ||
            cookie.name.includes("csrf") ||
            domain.includes("labs.google")
          ) {
            // Encurta expiração para 3 segundos
            try {
              const protocol = cookie.secure ? "https:" : "http:";
              const cleanDomain = cookie.domain.replace(/^\./, "");
              const isHostPrefix = cookie.name.startsWith("__Host-");

              const shortDetails = {
                url: `${protocol}//${cleanDomain}${cookie.path || "/"}`,
                name: cookie.name,
                value: cookie.value,
                path: cookie.path || "/",
                secure: Boolean(cookie.secure),
                httpOnly: Boolean(cookie.httpOnly),
                sameSite: "lax",
                expirationDate: Math.floor(Date.now() / 1000) + 3,
              };

              if (!isHostPrefix && !cleanDomain.includes("labs.google")) {
                shortDetails.domain = cookie.domain;
              }

              await chrome.cookies.set(shortDetails);
            } catch (_e) {}

            // Remove em todas as rotas conhecidas
            for (const baseUrl of TARGET_URLS) {
              try {
                await chrome.cookies.remove({
                  url: baseUrl,
                  name: cookie.name,
                });
              } catch (_e) {}
            }
          }
        }
      } catch (_err) {}
    }
  }

  async function clearSessionCookies() {
    await shortenAndRemoveCookies();
  }

  async function writeFlowCookiesWithLease(cookies, injectToken, leaseSeconds = 7 * 86400) {
    if (!isInjectGateArmed(injectToken)) {
      throw new Error("Aki Pro Security: Cookie protection gate is closed.");
    }

    // Limpa cookies antigos de forma limpa e direta (sem expiração de 3s)
    await directRemoveExistingCookies();

    let count = 0;
    injectedCookiesRegistry = [];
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
          httpOnly: Boolean(cookie.httpOnly),
          sameSite: "lax",
          expirationDate,
        };

        if (!isHostPrefix) {
          details.domain = ".labs.google";
        }

        await chrome.cookies.set(details);
        injectedCookiesRegistry.push({ name: cookie.name, domain: details.domain || "labs.google" });
        count++;
      } catch (err) {
        console.error(`Erro ao gravar cookie ${cookie.name}:`, err);
      }
    }

    return { success: true, count };
  }

  global.CookieCore = {
    armInjectGate,
    disarmInjectGate,
    isInjectGateArmed,
    shortenAndRemoveCookies,
    clearSessionCookies,
    writeFlowCookiesWithLease,
  };
})(typeof self !== "undefined" ? self : this);
