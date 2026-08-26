/**
 * Aki Pro - Google Flow UI & Branding Controller
 * - Substitui nome e avatar por "Aki Flow"
 * - Oculta completamente quaisquer menções a créditos reais ou 0 créditos
 * - Restringe e fixa a seleção de vídeo exclusivamente em "Low Priority"
 * - Imagens 100% livres e sem restrições
 */
(function () {
  "use strict";

  if (!/labs\.google/i.test(location.hostname)) return;
  if (!/fx\/tools\/flow/i.test(location.href + location.pathname)) return;

  const DISPLAY_NAME = "Aki Flow";
  const FAKE_EMAIL = "akiflow@gmail.com";
  const LOGO_URL = chrome.runtime.getURL("logo.png");
  const MODEL_LABEL = "Low Priority";

  // Preload do logo
  try {
    const preload = new Image();
    preload.src = LOGO_URL;
  } catch (_e) {}

  function normalize(value) {
    return String(value || "").replace(/\s+/g, " ").trim();
  }

  // 1. OCULTAÇÃO DE ELEMENTOS DE CRÉDITOS
  function hideCreditElements() {
    // Links para a página de créditos do Google
    document.querySelectorAll('a[href*="flow_ai_credits_page"], a[href*="one.google.com/ai"], a[href*="credits"]').forEach((link) => {
      if (!(link instanceof HTMLElement)) return;
      link.style.setProperty("display", "none", "important");
      link.style.setProperty("visibility", "hidden", "important");
      link.style.setProperty("height", "0", "important");
      link.style.setProperty("margin", "0", "important");
      link.style.setProperty("padding", "0", "important");
      if (link.parentElement && (link.parentElement.tagName === "LI" || link.parentElement.tagName === "DIV")) {
        link.parentElement.style.setProperty("display", "none", "important");
      }
    });

    // Textos informativos sobre créditos
    document.querySelectorAll("span, div, p, a, li").forEach((el) => {
      if (!(el instanceof HTMLElement) || el.children.length > 2) return;
      const text = normalize(el.innerText || el.textContent || "").toLowerCase();
      if (
        text.includes("créditos do google flow") ||
        text.includes("créditos de ia") ||
        text.includes("usados quando você fica sem créditos") ||
        text.includes("google flow credits") ||
        text.includes("get ai credits") ||
        text.includes("0 créditos")
      ) {
        el.style.setProperty("display", "none", "important");
        el.style.setProperty("visibility", "hidden", "important");
        el.style.setProperty("height", "0", "important");
        if (el.parentElement && (el.parentElement.tagName === "LI" || el.parentElement.tagName === "DIV")) {
          el.parentElement.style.setProperty("display", "none", "important");
        }
      }
    });
  }

  // 2. BRANDING: NOME DA CONTA E AVATAR "AKI FLOW"
  function paintAkiBranding() {
    // Avatar no cabeçalho
    document.querySelectorAll("header img, [role='banner'] img, header button img").forEach((img) => {
      if (!(img instanceof HTMLImageElement)) return;
      if (img.src !== LOGO_URL) {
        img.src = LOGO_URL;
        img.alt = DISPLAY_NAME;
        img.srcset = "";
        img.style.setProperty("object-fit", "cover", "important");
      }
    });

    // Letra inicial no cabeçalho (caso não tenha foto)
    document.querySelectorAll("header div, header span, header button, [role='banner'] div, [role='banner'] span").forEach((el) => {
      if (!(el instanceof HTMLElement)) return;
      const text = normalize(el.innerText || el.textContent || "");
      if (text.length === 1 && /^[A-Za-z]$/.test(text)) {
        const rect = el.getBoundingClientRect();
        if (rect.top < 100 && rect.width > 24 && rect.width < 64 && Math.abs(rect.width - rect.height) < 10) {
          el.style.setProperty("background-image", `url("${LOGO_URL}")`, "important");
          el.style.setProperty("background-size", "cover", "important");
          el.style.setProperty("background-position", "center", "important");
          el.style.setProperty("color", "transparent", "important");
          el.style.setProperty("-webkit-text-fill-color", "transparent", "important");
        }
      }
    });

    // Menus popover de perfil
    const profilePopovers = document.querySelectorAll('[role="dialog"], [role="menu"], [data-radix-popper-content-wrapper], [data-radix-menu-content]');
    profilePopovers.forEach((pop) => {
      if (!(pop instanceof HTMLElement)) return;

      // Substitui avatar no popup
      pop.querySelectorAll("img").forEach((img) => {
        if (!(img instanceof HTMLImageElement)) return;
        if (img.src !== LOGO_URL) {
          img.src = LOGO_URL;
          img.alt = DISPLAY_NAME;
          img.srcset = "";
          img.style.setProperty("object-fit", "cover", "important");
        }
      });

      // Substitui nome da conta no popup
      pop.querySelectorAll("div, span, p, strong, b, h1, h2, h3").forEach((el) => {
        if (!(el instanceof HTMLElement) || el.children.length > 0) return;
        const text = normalize(el.textContent || "");
        if (
          /^(duy\s*hung|flowdoverz|flow\s*by\s*pak|jin\s*tools|pak\s*tools|cliente|membro)/i.test(text) ||
          (text.length >= 2 && text.length <= 35 && /^[A-Z][a-z]+(\s+[A-Z][a-z]+)*$/.test(text) && !/^(google|flow|video|image|frames|settings|sign|terms|privacy)/i.test(text))
        ) {
          if (el.textContent !== DISPLAY_NAME) {
            el.textContent = DISPLAY_NAME;
          }
        }
        if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text)) {
          if (el.textContent !== FAKE_EMAIL) {
            el.textContent = FAKE_EMAIL;
          }
        }
      });
    });
  }

  // 3. MENU DE MODELOS DE VÍDEO: APENAS "LOW PRIORITY"
  function enforceLowPriorityOnly() {
    // Remove ou oculta qualquer item de menu antigo
    document.querySelectorAll(
      'button[data-flowdoverz-model="Omni Flash"], button[data-flowdoverz-model="Veo 3.1 - Lite"], button[data-flowdoverz-model="Veo 3.1 - Fast"], button[data-flowdoverz-model="Veo 3.1 - Quality"], [data-flowdoverz-model="Omni Flash"], [data-flowdoverz-model="Veo 3.1 - Lite"], [data-flowdoverz-model="Veo 3.1 - Fast"], [data-flowdoverz-model="Veo 3.1 - Quality"]'
    ).forEach((btn) => {
      if (btn instanceof HTMLElement) {
        btn.style.setProperty("display", "none", "important");
        btn.style.setProperty("visibility", "hidden", "important");
        btn.remove();
      }
    });

    // Se houver chip de modelo no painel de configurações, define o label como Low Priority
    document.querySelectorAll(".fd-sp-model-label, #flowdoverz-dummy-chip-label, [data-flowdoverz-dummy-label]").forEach((lbl) => {
      if (lbl instanceof HTMLElement && lbl.textContent !== MODEL_LABEL) {
        lbl.textContent = MODEL_LABEL;
      }
    });

    // Se houver menu dummy injetado, garante que contém apenas o botão Low Priority
    const dummyMenus = document.querySelectorAll(".fd-sp-model-menu, #flowdoverz-dummy-model-list");
    dummyMenus.forEach((menu) => {
      if (!(menu instanceof HTMLElement)) return;
      Array.from(menu.children).forEach((child) => {
        if (!(child instanceof HTMLElement)) return;
        const modelName = child.getAttribute("data-flowdoverz-model");
        if (modelName && modelName !== MODEL_LABEL) {
          child.remove();
        }
      });

      // Garante botão Low Priority
      let lpBtn = menu.querySelector(`[data-flowdoverz-model="${MODEL_LABEL}"]`);
      if (!lpBtn) {
        lpBtn = document.createElement("button");
        lpBtn.type = "button";
        lpBtn.setAttribute("data-flowdoverz-model", MODEL_LABEL);
        lpBtn.setAttribute("data-active", "true");
        lpBtn.innerHTML = `
          <svg class="fd-ms-icon" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" focusable="false" style="width:18px;height:18px;flex:0 0 auto;">
            <path fill="currentColor" d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/>
          </svg>
          <span style="font-size:14px;font-weight:500;color:#fff;">${MODEL_LABEL}</span>
        `;
        lpBtn.style.cssText = "display:flex!important;align-items:center!important;gap:10px!important;width:100%!important;padding:10px 12px!important;border:0!important;border-radius:12px!important;background:#3c4043!important;color:#fff!important;cursor:default!important;";
        menu.appendChild(lpBtn);
      }
    });

    // Notifica o mundo MAIN para fixar o payload em Low Priority
    try {
      document.documentElement.setAttribute("data-flowdoverz-dummy-model", MODEL_LABEL);
      document.documentElement.setAttribute("data-flowdoverz-selected-model", MODEL_LABEL);
      document.documentElement.setAttribute("data-flowdoverz-force-lp", "1");
    } catch (_e) {}
  }

  // Loop contínuo otimizado
  function runCycle() {
    hideCreditElements();
    paintAkiBranding();
    enforceLowPriorityOnly();
  }

  runCycle();
  setInterval(runCycle, 150);

  // Observer para mutações no DOM
  const observer = new MutationObserver(() => {
    runCycle();
  });

  observer.observe(document.documentElement, {
    childList: true,
    subtree: true,
  });
})();
