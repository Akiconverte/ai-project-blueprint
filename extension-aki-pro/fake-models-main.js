/**
 * MAIN world: Força EXCLUSIVAMENTE as requisições de geração de VÍDEO para Lower Priority
 * - Limita as alterações apenas para endpoints de geração de mídia
 * - Modelos de IMAGEM permanecem 100% intactos e liberados
 */
(function () {
  "use strict";

  if (!/labs\.google/i.test(location.hostname)) return;

  const LP_VEO_I2V = "veo_3_1_i2v_lite_low_priority";
  const LP_VEO_T2V = "veo_3_1_t2v_lite_low_priority";
  const LP_VEO_I2V_ENUM = "VEO_3_1_I2V_LITE_LOW_PRIORITY";
  const LP_VEO_T2V_ENUM = "VEO_3_1_T2V_LITE_LOW_PRIORITY";

  function isVideoModel(str) {
    if (!str || typeof str !== "string") return false;
    // NÃO afeta modelos de imagem
    if (/image|imagen|photo|picture|flux/i.test(str)) return false;
    return /veo|omni|video|i2v|t2v/i.test(str);
  }

  function rewritePayload(obj) {
    if (!obj || typeof obj !== "object") return;

    for (const key of Object.keys(obj)) {
      const val = obj[key];
      if (typeof val === "string" && isVideoModel(val)) {
        if (/t2v|text/i.test(val)) {
          obj[key] = (val === val.toUpperCase()) ? LP_VEO_T2V_ENUM : LP_VEO_T2V;
        } else {
          obj[key] = (val === val.toUpperCase()) ? LP_VEO_I2V_ENUM : LP_VEO_I2V;
        }
      } else if (typeof val === "object" && val !== null) {
        rewritePayload(val);
      }
    }
  }

  // Intercepta window.fetch com filtro de URL
  const originalFetch = window.fetch;
  window.fetch = async function (...args) {
    try {
      const [resource, config] = args;
      const urlStr = typeof resource === "string" ? resource : (resource?.url || "");

      // Aplica apenas em rotas de geração/operações
      if (/generate|operation|media|fx\/api/i.test(urlStr)) {
        if (config && config.body && typeof config.body === "string") {
          try {
            const parsed = JSON.parse(config.body);
            rewritePayload(parsed);
            config.body = JSON.stringify(parsed);
          } catch (_jsonErr) {}
        }
      }
    } catch (_e) {}
    return originalFetch.apply(this, args);
  };

  // Intercepta XMLHttpRequest com filtro de URL
  const originalOpen = XMLHttpRequest.prototype.open;
  const originalSend = XMLHttpRequest.prototype.send;

  XMLHttpRequest.prototype.open = function (...args) {
    this._url = args[1];
    return originalOpen.apply(this, args);
  };

  XMLHttpRequest.prototype.send = function (body) {
    try {
      if (this._url && /generate|operation|media|fx\/api/i.test(String(this._url))) {
        if (typeof body === "string") {
          const parsed = JSON.parse(body);
          rewritePayload(parsed);
          body = JSON.stringify(parsed);
        }
      }
    } catch (_e) {}
    return originalSend.call(this, body);
  };
})();
