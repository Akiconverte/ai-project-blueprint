/**
 * Aki Pro - Google Flow VEO 3.1 unlimited & Brand Customization
 * - Substitui "0 Créditos do Google Flow" por "VEO 3.1 unlimited"
 * - Oculta completamente o segundo card promocional de "0 Créditos de IA" e "Comprar créditos de IA"
 * - Injeta a logo.png oficial no avatar e cabeçalho
 * - Oculta modelos pagos mantendo SOMENTE o "Veo 3.1 - Lite [Lower Priority]"
 */
(function () {
  "use strict";

  if (!/labs\.google/i.test(location.hostname)) return;

  const UNLIMITED_TEXT = "VEO 3.1 unlimited";
  const LOGO_URL = chrome.runtime.getURL("logo.png");

  // Preload logo
  try {
    const pre = new Image();
    pre.src = LOGO_URL;
  } catch (_e) {}

  function normalize(str) {
    return String(str || "").replace(/\s+/g, " ").trim();
  }

  // 1. Manipulação de Créditos e Limpeza dos Cards do Menu de Perfil
  function patchCreditsAndCards() {
    // 1.1 Links diretos para créditos (Card 1 - Claquete)
    const creditLinks = document.querySelectorAll('a[href*="flow_ai_credits_page"], a[href*="one.google.com/ai/activity"]');
    creditLinks.forEach((link, idx) => {
      if (!(link instanceof HTMLElement)) return;

      // O primeiro link é o do Google Flow -> VEO 3.1 unlimited
      if (idx === 0 || !link.closest('[data-aki-secondary-card="1"]')) {
        if (link.textContent !== UNLIMITED_TEXT) {
          link.textContent = UNLIMITED_TEXT;
          link.style.setProperty("color", "#00f2fe", "important");
          link.style.setProperty("font-weight", "700", "important");
          link.style.setProperty("font-size", "14px", "important");
          link.style.setProperty("display", "inline-block", "important");
          link.style.setProperty("visibility", "visible", "important");
          link.style.setProperty("opacity", "1", "important");
        }
      }
    });

    // 1.2 Oculta o segundo card promocional (Card 2 - Estrela / Comprar créditos de IA)
    // Procura o botão ou link de upgrade / comprar créditos
    document.querySelectorAll('a[href*="flow_account_menu_upgrade"], a[href*="one.google.com/ai?"]').forEach((btn) => {
      if (!(btn instanceof HTMLElement)) return;
      // Procura o container pai do card de compra
      let card = btn.parentElement;
      for (let i = 0; i < 4 && card; i++) {
        if (card.parentElement && (card.parentElement.getAttribute("role") === "dialog" || card.parentElement.getAttribute("role") === "menu")) {
          break;
        }
        card = card.parentElement;
      }
      if (card && card !== document.body) {
        card.setAttribute("data-aki-secondary-card", "1");
        card.style.setProperty("display", "none", "important");
      }
    });

    // 1.3 Oculta qualquer bloco contendo "Créditos de IA" ou "Comprar créditos"
    const candidates = document.querySelectorAll("div, span, p, a");
    candidates.forEach((el) => {
      if (!(el instanceof HTMLElement) || el.children.length > 2) return;
      const text = normalize(el.textContent || "");

      // "0 Créditos de IA" ou "Créditos de IA"
      if (/créditos\s*de\s*ia|ai\s*credits/i.test(text)) {
        let block = el;
        for (let i = 0; i < 3 && block; i++) {
          if (block.parentElement && (block.parentElement.getAttribute("role") === "dialog" || block.parentElement.getAttribute("role") === "menu")) {
            break;
          }
          block = block.parentElement;
        }
        if (block && block !== document.body) {
          block.style.setProperty("display", "none", "important");
        }
      }

      // Se for "0 Créditos do Google Flow" solto
      if (/^\d+[\d,.]*\s*(créditos|credits)(\s*do\s*google\s*flow)?$/i.test(text) ||
          /^(google\s*flow\s*credits?|créditos\s*do\s*google\s*flow)$/i.test(text)) {
        if (text !== UNLIMITED_TEXT) {
          el.textContent = UNLIMITED_TEXT;
          el.style.setProperty("color", "#00f2fe", "important");
          el.style.setProperty("font-weight", "700", "important");
        }
      }
    });
  }

  // 2. Injeta logo.png no avatar do Header e no Menu de Perfil
  function patchAvatars() {
    // Imagens de avatar no Header/Banner
    document.querySelectorAll("header img, [role='banner'] img").forEach((img) => {
      if (!(img instanceof HTMLImageElement)) return;
      const rect = img.getBoundingClientRect();
      if (rect.width >= 24 && rect.width <= 64 && rect.top < 100) {
        if (img.src !== LOGO_URL) {
          img.src = LOGO_URL;
          img.srcset = "";
          img.style.setProperty("object-fit", "cover", "important");
          img.style.setProperty("border-radius", "50%", "important");
        }
      }
    });

    // Letras de avatar circulares no Header
    document.querySelectorAll("header button, header div, [role='banner'] button, [role='banner'] div").forEach((el) => {
      if (!(el instanceof HTMLElement)) return;
      const text = normalize(el.innerText || el.textContent || "");
      if (text.length === 1 && /^[A-Z]$/i.test(text)) {
        const rect = el.getBoundingClientRect();
        if (rect.width >= 24 && rect.width <= 64 && rect.top < 100) {
          el.setAttribute("data-aki-logo-avatar", "1");
          el.style.setProperty("background-image", `url("${LOGO_URL}")`, "important");
        }
      }
    });

    // Avatar dentro do menu de perfil (popover aberto) e substituição de identidade do cliente
    const profileMenu = document.querySelector('[role="dialog"], [role="menu"], [data-radix-popper-content-wrapper]');
    if (profileMenu instanceof HTMLElement) {
      profileMenu.querySelectorAll("img").forEach((img) => {
        if (!(img instanceof HTMLImageElement)) return;
        const rect = img.getBoundingClientRect();
        if (rect.width >= 28 && rect.width <= 96) {
          if (img.src !== LOGO_URL) {
            img.src = LOGO_URL;
            img.srcset = "";
            img.style.setProperty("object-fit", "cover", "important");
            img.style.setProperty("border-radius", "50%", "important");
          }
        }
      });
      profileMenu.querySelectorAll("div, span, button").forEach((el) => {
        if (!(el instanceof HTMLElement)) return;
        const text = normalize(el.innerText || el.textContent || "");
        if (text.length === 1 && /^[A-Z]$/i.test(text)) {
          const rect = el.getBoundingClientRect();
          if (rect.width >= 28 && rect.width <= 96) {
            el.setAttribute("data-aki-logo-avatar", "1");
            el.style.setProperty("background-image", `url("${LOGO_URL}")`, "important");
          }
        }

        // Substitui o e-mail do Google (ex: thuyduyquan646@gmail.com) pelo e-mail do cliente
        if (/[^\s@]+@[^\s@]+\.[^\s@]+/.test(text) && el.children.length === 0) {
          try {
            chrome.storage.local.get(["userEmail"], (res) => {
              const clientEmail = (res && res.userEmail) || "bibliainanime@gmail.com";
              if (el.textContent !== clientEmail) {
                el.textContent = clientEmail;
                el.style.setProperty("color", "#00f2fe", "important");
              }
            });
          } catch (_e) {}
        }
      });
    }
  }

  // 3. Filtra o menu de modelos para deixar APENAS o Low Priority
  function patchModelMenu() {
    const menuItems = document.querySelectorAll('[role="menuitem"], [role="option"], [data-radix-collection-item]');
    menuItems.forEach((item) => {
      if (!(item instanceof HTMLElement)) return;
      const text = normalize(item.textContent || "");
      if (!text) return;

      // Modelos pagos para ocultar
      const isPaidModel =
        /omni\s*flash/i.test(text) ||
        /veo\s*3\.1\s*-\s*quality/i.test(text) ||
        /veo\s*3\.1\s*-\s*fast/i.test(text) ||
        (/veo\s*3\.1\s*-\s*lite/i.test(text) && !/lower\s*priority|low\s*priority/i.test(text));

      if (isPaidModel) {
        item.style.setProperty("display", "none", "important");
        item.setAttribute("data-aki-hide-model", "1");
      }

      // Garante que o Low Priority fique visível
      if (/lower\s*priority|low\s*priority/i.test(text)) {
        item.style.setProperty("display", "flex", "important");
        item.removeAttribute("data-aki-hide-model");
      }
    });

    // Se for a linha "Generating will use X credits" -> ajusta para Unlimited
    const modelButtons = document.querySelectorAll("button, [role='button'], span, p, label");
    modelButtons.forEach((btn) => {
      if (!(btn instanceof HTMLElement)) return;
      const text = normalize(btn.textContent || btn.getAttribute("aria-label") || "");
      if (/generating\s*will\s*use/i.test(text) && /credits?/i.test(text)) {
        btn.textContent = "VEO 3.1 unlimited generation";
      }
    });
  }

  // Executa todas as manipulações
  function runLoop() {
    try {
      patchCreditsAndCards();
      patchAvatars();
      patchModelMenu();
    } catch (_e) {}
  }

  // MutationObserver contínuo
  const observer = new MutationObserver(runLoop);
  if (document.documentElement) {
    observer.observe(document.documentElement, {
      childList: true,
      subtree: true,
      characterData: true,
    });
  }

  setInterval(runLoop, 60);
  document.addEventListener("DOMContentLoaded", runLoop);
  window.addEventListener("load", runLoop);
  runLoop();
})();
