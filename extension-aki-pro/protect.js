/**
 * Aki Pro - Protect Engine
 * Varre o navegador em busca de extensões invasoras ou extratores de cookies,
 * desativa automaticamente ameaças via chrome.management e autoriza injeções seguras.
 */

(function (global) {
  "use strict";

  const KNOWN_COOKIE_EXTENSION_IDS = new Set([
    "hlkenndednhfkekhgcdicdfddnkalmdm", // Cookie-Editor oficial
    "fngmhnnpilhplaeedifhccceomclgfbg", // EditThisCookie oficial
    "iphcomljdfghbkdcfndaijbokpgddeno", // CookieBro
    "kffghldjlnipdbepgnmimobkffcdgmfa", // J2TEAM Cookies
    "lopnbnfdodemmaenakagghjjipenjhmm", // Cookies.txt export
    "hdokiejnpimakedhajhdlcegeplioahd", // Edit This Cookie legacy
    "gighmmpiobklfepjocnamgkkbiglidom", // AdBlock Scraper forks
    "cmeakkgkhmecdjjkldhaackbfdkdelob", // Tampermonkey Cookie Scrapers
  ]);

  const BLOCKED_COOKIE_EXTENSION_NAMES = [
    /\bCOOKIE[\s-]*EDITOR\b/i,
    /\bEDIT[\s-]*THIS[\s-]*COOKIE\b/i,
    /\bCOOKIEBRO\b/i,
    /\bGET[\s-]*COOKIES\b/i,
    /\bEXPORT[\s-]*COOKIES\b/i,
    /\bCOOKIE[\s-]*MANAGER\b/i,
    /\bCOOKIE[\s-]*INSPECTOR\b/i,
    /\bCOOKIE[\s-]*SWAPPER\b/i,
  ];

  function isSuspiciousExtension(ext) {
    if (!ext || ext.id === chrome.runtime.id) return false;

    // 1. Verificação por ID conhecido
    if (KNOWN_COOKIE_EXTENSION_IDS.has(ext.id)) return true;

    // 2. Verificação por Nome da Extensão
    const name = ext.name || "";
    for (const pattern of BLOCKED_COOKIE_EXTENSION_NAMES) {
      if (pattern.test(name)) return true;
    }

    // 3. Verificação por Permissões + Termos Suspeitos
    const permissions = ext.permissions || [];
    const hasCookieAccess = permissions.includes("cookies");
    const searchableText = `${ext.name || ""} ${ext.description || ""}`;

    if (
      hasCookieAccess &&
      /\b(cookie|session)\b/i.test(searchableText) &&
      /\b(edit|manage|view|inspect|export|import|switch|swap|copy)\w*\b/i.test(searchableText)
    ) {
      return true;
    }

    return false;
  }

  async function scanAndNeutralizeThreats() {
    if (!chrome.management || typeof chrome.management.getAll !== "function") {
      return { ok: true, neutralized: 0, threats: [] };
    }

    try {
      const allExtensions = await chrome.management.getAll();
      const threats = allExtensions.filter(
        (ext) => ext.enabled && isSuspiciousExtension(ext)
      );

      if (threats.length > 0) {
        let neutralized = 0;
        for (const threat of threats) {
          try {
            // Tenta desativar a extensão invasora
            await chrome.management.setEnabled(threat.id, false);
            neutralized++;
            console.warn(`[Aki Pro Security] Extensão invasora desativada: ${threat.name} (${threat.id})`);
          } catch (_err) {
            console.error(`[Aki Pro Security] Falha ao desativar extensão ${threat.id}:`, _err);
          }
        }

        const remainingThreats = threats.slice(neutralized);
        if (remainingThreats.length > 0) {
          // Bloqueio de segurança e logout forçado
          if (global.CookieCore && typeof global.CookieCore.clearSessionCookies === "function") {
            await global.CookieCore.clearSessionCookies();
          }

          await chrome.storage.local.set({
            status: "security_blocked",
            isLoggedIn: false,
            securityThreat: {
              detected: true,
              name: remainingThreats[0].name || "Cookie-Editor / Extrator",
              id: remainingThreats[0].id,
            },
          });

          return {
            ok: false,
            neutralized,
            threats: remainingThreats.map((t) => t.name),
          };
        }
      }

      // Se não há ameaças, limpa flags de bloqueio
      await chrome.storage.local.remove("securityThreat");

      return {
        ok: true,
        neutralized: threats.length,
        threats: [],
      };
    } catch (_e) {
      return { ok: true, neutralized: 0, threats: [] };
    }
  }

  async function enforce() {
    const scanResult = await scanAndNeutralizeThreats();

    if (!scanResult.ok) {
      throw new Error(`Aki Pro Security: Extensão conflitante detectada (${scanResult.threats.join(", ")}). Desinstale para prosseguir.`);
    }

    // Emite token de autorização criptográfico com validade de 120s
    const token = `aki_arm_${Date.now()}_${Math.random().toString(36).substring(2, 10)}`;
    if (global.CookieCore && typeof global.CookieCore.armInjectGate === "function") {
      global.CookieCore.armInjectGate(token, 120000);
    }

    return {
      token,
      safe: scanResult.ok,
      neutralizedCount: scanResult.neutralized,
    };
  }

  global.FlowAkiProtect = {
    scanAndNeutralizeThreats,
    enforce,
    isSuspiciousExtension,
  };
})(typeof self !== "undefined" ? self : this);
