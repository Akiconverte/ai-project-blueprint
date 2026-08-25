/**
 * Aki Pro - Google Flow Workspace & Model Controller
 * - Injeta logo oficial Aki Pro sobre o avatar do Google
 * - Oculta cards promocionais de compra de créditos da conta compartilhada
 * - Filtra modelos de vídeo garantindo seleção de Low Priority sem interferir nos modelos de imagem
 */
(function () {
  "use strict";

  if (!/labs\.google/i.test(location.hostname)) return;

  const LOGO_URL = chrome.runtime.getURL("logo.png");

  try {
    const pre = new Image();
    pre.src = LOGO_URL;
  } catch (_e) {}

  function normalize(str) {
    return String(str || "").replace(/\s+/g, " ").trim();
  }

  // 1. Oculta cards de compra/upgrade de créditos da conta compartilhada
  function patchAccountMenu() {
    document.querySelectorAll('a[href*="flow_account_menu_upgrade"], a[href*="one.google.com/ai?"]').forEach((btn) => {
      if (!(btn instanceof HTMLElement)) return;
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

    const candidates = document.querySelectorAll("div, span, p, a");
    candidates.forEach((el) => {
      if (!(el instanceof HTMLElement) || el.children.length > 2) return;
      const text = normalize(el.textContent || "");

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
    });
  }

  // 2. Injeta logo Aki Pro no avatar do Header e Menu de Perfil
  function patchAvatars() {
    document.querySelectorAll("header img, [role='banner'] img").forEach((img) => {
      if (!(img instanceof HTMLImageElement)) return;
      const rect = img.getBoundingClientRect();
      if (rect.width >= 24 && rect.width <= 48) {
        if (img.src !== LOGO_URL) {
          img.src = LOGO_URL;
          img.srcset = "";
          img.style.setProperty("object-fit", "cover", "important");
          img.style.setProperty("border-radius", "50%", "important");
        }
      }
    });

    document.querySelectorAll("header div, [role='banner'] div, header button, [role='banner'] button").forEach((el) => {
      if (!(el instanceof HTMLElement)) return;
      const text = normalize(el.innerText || el.textContent || "");
      if (text.length === 1 && /^[A-Z]$/i.test(text)) {
        const rect = el.getBoundingClientRect();
        if (rect.width >= 24 && rect.width <= 48) {
          el.setAttribute("data-aki-logo-avatar", "1");
          el.style.setProperty("background-image", `url("${LOGO_URL}")`, "important");
        }
      }
    });
  }

  // 3. Filtra apenas modelos pagos de VÍDEO (mantém todos os de imagem liberados)
  function patchModelMenu() {
    const menuItems = document.querySelectorAll('[role="menuitem"], [role="option"], [data-radix-collection-item]');
    menuItems.forEach((item) => {
      if (!(item instanceof HTMLElement)) return;
      const text = normalize(item.textContent || "");
      if (!text) return;

      // Se for modelo de IMAGEM (Imagen, ImageFX, etc.), nunca oculta!
      if (/image|imagen|photo|picture|flux/i.test(text)) {
        item.style.setProperty("display", "flex", "important");
        item.removeAttribute("data-aki-hide-model");
        return;
      }

      // Modelos pagos de VÍDEO para ocultar
      const isPaidVideoModel =
        /omni\s*flash/i.test(text) ||
        /veo\s*3\.1\s*-\s*quality/i.test(text) ||
        /veo\s*3\.1\s*-\s*fast/i.test(text) ||
        (/veo\s*3\.1\s*-\s*lite/i.test(text) && !/lower\s*priority|low\s*priority/i.test(text));

      if (isPaidVideoModel) {
        item.style.setProperty("display", "none", "important");
        item.setAttribute("data-aki-hide-model", "1");
      }

      if (/lower\s*priority|low\s*priority/i.test(text)) {
        item.style.setProperty("display", "flex", "important");
        item.removeAttribute("data-aki-hide-model");
      }
    });

    // Auto-seleção no botão combobox se não estiver em Lower Priority (JavaScript puro, sem 'as any')
    const comboboxes = document.querySelectorAll("button[aria-haspopup='menu'], button[aria-haspopup='listbox'], [role='combobox']");
    comboboxes.forEach((cb) => {
      if (!(cb instanceof HTMLElement)) return;
      const text = normalize(cb.textContent || "");
      if (/veo|omni|video/i.test(text) && !/lower\s*priority|low\s*priority/i.test(text)) {
        const lpOption = document.querySelector('[role="menuitem"]:not([data-aki-hide-model]), [role="option"]:not([data-aki-hide-model])');
        if (lpOption && /lower\s*priority|low\s*priority/i.test(lpOption.textContent || "")) {
          if (typeof lpOption.click === "function") {
            lpOption.click();
          }
        }
      }
    });
  }

  function runLoop() {
    try {
      patchAccountMenu();
      patchAvatars();
      patchModelMenu();
    } catch (_e) {}
  }

  const observer = new MutationObserver(runLoop);
  if (document.documentElement) {
    observer.observe(document.documentElement, {
      childList: true,
      subtree: true,
      characterData: true,
    });
  }

  setInterval(runLoop, 100);
  document.addEventListener("DOMContentLoaded", runLoop);
  window.addEventListener("load", runLoop);
  runLoop();
})();
