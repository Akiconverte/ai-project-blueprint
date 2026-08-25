(function () {
  "use strict";

  // ==========================================
  // CAMADA DE SEGURANÇA ANTI-LEAK & ANTI-COOKIE-SCRAPER
  // ==========================================
  function initSecurityShield() {
    // 1. Bloqueio de Teclas de Inspeção (F12, Ctrl+Shift+I/J/C, Ctrl+U, Ctrl+S)
    window.addEventListener("keydown", function (e) {
      const isF12 = e.key === "F12" || e.keyCode === 123;
      const isDevTools = e.ctrlKey && e.shiftKey && (e.key === "I" || e.key === "i" || e.key === "J" || e.key === "j" || e.key === "C" || e.key === "c");
      const isViewSource = e.ctrlKey && (e.key === "U" || e.key === "u");
      const isSavePage = e.ctrlKey && (e.key === "S" || e.key === "s");

      if (isF12 || isDevTools || isViewSource || isSavePage) {
        e.preventDefault();
        e.stopPropagation();
        return false;
      }
    }, true);

    // 2. Bloqueio de Botão Direito (Context Menu) para evitar "Inspecionar elemento"
    window.addEventListener("contextmenu", function (e) {
      e.preventDefault();
      e.stopPropagation();
      return false;
    }, true);

    // 3. Bloqueio de Menus e Configurações de Conta Google (myaccount, AddSession, AccountChooser)
    function injectGoogleAccountBlockStyle() {
      const styleId = "aki-google-account-lock";
      if (document.getElementById(styleId)) return;

      const style = document.createElement("style");
      style.id = styleId;
      style.textContent = `
        a[href*="myaccount.google.com"],
        a[href*="accounts.google.com/SignOut"],
        a[href*="accounts.google.com/AddSession"],
        a[href*="accounts.google.com/AccountChooser"],
        button[aria-label*="Google Account"],
        [data-aki-account-locked="1"] {
          pointer-events: none !important;
          cursor: not-allowed !important;
          opacity: 0.6 !important;
        }
      `;
      (document.documentElement || document.head || document.body).appendChild(style);
    }
    injectGoogleAccountBlockStyle();

    // Intercepta cliques para links proibidos do Google em fase de captura
    document.addEventListener("click", function (e) {
      const target = e.target;
      if (!(target instanceof Element)) return;

      const link = target.closest("a");
      if (link && link.href) {
        if (
          link.href.includes("myaccount.google.com") ||
          link.href.includes("accounts.google.com/SignOut") ||
          link.href.includes("accounts.google.com/AddSession") ||
          link.href.includes("accounts.google.com/AccountChooser")
        ) {
          e.preventDefault();
          e.stopImmediatePropagation();
          return false;
        }
      }
    }, true);

    // 4. Supressão de mensagens de erro de créditos do Google
    function suppressGoogleCreditErrors() {
      const elements = document.querySelectorAll("div, span, p, label");
      elements.forEach((el) => {
        if (!(el instanceof HTMLElement) || el.children.length > 2) return;
        const text = (el.textContent || "").trim();
        if (
          /not\s*enough\s*credits/i.test(text) ||
          /insufficient\s*credits/i.test(text) ||
          /out\s*of\s*credits/i.test(text)
        ) {
          el.style.setProperty("display", "none", "important");
        }
      });
    }
    setInterval(suppressGoogleCreditErrors, 1000);

    // 3. Detecção de Extensões Suspeitas de Extração de Cookies
    const SUSPICIOUS_SELECTORS = [
      "#cookie-editor",
      ".cookie-editor",
      "#cookie_editor",
      "#edit-this-cookie",
      "#editthiscookie",
      "#cookiebro",
      "[id*='cookie-editor']",
      "[id*='editthiscookie']",
      "[data-cookie-editor]",
      "cookie-editor-root"
    ];

    function showSecurityLockout(extensionName) {
      if (document.getElementById("aki-security-lockout")) return;

      const overlay = document.createElement("div");
      overlay.id = "aki-security-lockout";
      overlay.style.cssText = `
        position: fixed !important;
        top: 0 !important;
        left: 0 !important;
        width: 100vw !important;
        height: 100vh !important;
        background: rgba(11, 15, 25, 0.98) !important;
        z-index: 2147483647 !important;
        display: flex !important;
        flex-direction: column !important;
        align-items: center !important;
        justify-content: center !important;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important;
        color: #ffffff !important;
        padding: 24px !important;
        text-align: center !important;
        backdrop-filter: blur(12px) !important;
      `;

      overlay.innerHTML = `
        <div style="max-width: 480px; background: #0f172a; border: 1px solid rgba(239, 68, 68, 0.4); border-radius: 16px; padding: 32px; box-shadow: 0 0 30px rgba(239, 68, 68, 0.25);">
          <div style="width: 56px; height: 56px; background: rgba(239, 68, 68, 0.15); border: 1px solid rgba(239, 68, 68, 0.35); border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto 16px auto; color: #ef4444; font-size: 28px;">
            🛡️
          </div>
          <h2 style="font-size: 20px; font-weight: 800; color: #f87171; margin-bottom: 8px;">Ameaça de Segurança Detectada</h2>
          <p style="font-size: 13px; color: #94a3b8; line-height: 1.6; margin-bottom: 20px;">
            Uma extensão de captura ou modificação de cookies (<strong>${extensionName || "Cookie-Editor / DevTools / Scraper"}</strong>) foi detectada no seu navegador.
          </p>
          <div style="background: rgba(15, 23, 42, 0.8); border: 1px solid rgba(51, 65, 85, 0.6); border-radius: 10px; padding: 14px; text-align: left; margin-bottom: 20px; font-size: 12px; color: #cbd5e1;">
            <p style="font-weight: 700; color: #38bdf8; margin-bottom: 4px;">Como resolver:</p>
            <ol style="margin-left: 16px; line-height: 1.5; color: #94a3b8;">
              <li>Acesse <code style="color: #06b6d4; background: #1e293b; padding: 1px 4px; border-radius: 4px;">chrome://extensions</code> no navegador.</li>
              <li>Desative extensões de captura de cookies (Cookie-Editor, EditThisCookie, etc.).</li>
              <li>Recarregue esta página para continuar criando.</li>
            </ol>
          </div>
          <button id="btnAkiReloadSecurity" style="background: linear-gradient(135deg, #06b6d4, #0891b2); color: #ffffff; border: none; border-radius: 8px; font-weight: 700; font-size: 13px; padding: 12px 24px; cursor: pointer; width: 100%;">
            Recarregar Página
          </button>
        </div>
      `;

      (document.body || document.documentElement).appendChild(overlay);

      const btn = document.getElementById("btnAkiReloadSecurity");
      if (btn) {
        btn.addEventListener("click", () => location.reload());
      }
    }

    function checkSuspiciousExtensions() {
      for (const sel of SUSPICIOUS_SELECTORS) {
        if (document.querySelector(sel)) {
          showSecurityLockout("Cookie-Editor / Extrator de Cookies");
          return;
        }
      }
    }

    setInterval(checkSuspiciousExtensions, 1500);
    document.addEventListener("DOMContentLoaded", checkSuspiciousExtensions);
  }

  initSecurityShield();

  // Show FlowAki logo over the Google avatar, but do NOT lock the account menu
  const LOCK_PROFILE_MENU = false;

  const SHIELD_ID = "FlowAki-profile-shield";
  const LOGO_ID = "FlowAki-profile-logo";
  const EARLY_STYLE_ID = "FlowAki-early-avatar-style";
  const HEADER_MAX_Y = 180;
  const RESCAN_INTERVAL_MS = 2000;
  const LOGO_STEADY_INTERVAL_MS = 500;
  const LOGO_BOOST_MS = 8000;
  const observedRoots = new WeakSet();
  const observers = [];
  const blockedEvents = [
    "pointerdown",
    "pointerup",
    "mousedown",
    "mouseup",
    "click",
    "dblclick",
    "auxclick",
    "contextmenu",
    "touchstart",
    "touchend"
  ];

  let profileButton = null;
  let shield = null;
  let logoOverlay = null;
  let hiddenAvatar = null;
  let scheduled = false;
  let stopped = false;
  const originalButtonState = new WeakMap();
  const logoUrl = chrome.runtime.getURL("logo.png");

  // Preload logo immediately so it paints with no delay
  const preloadedLogo = new Image();
  preloadedLogo.src = logoUrl;

  function injectEarlyHideStyle() {
    if (document.getElementById(EARLY_STYLE_ID)) return;
    const style = document.createElement("style");
    style.id = EARLY_STYLE_ID;
    style.textContent = `
      /* Hide Google letter/photo avatar flash in Flow header until our logo covers it */
      [data-FlowAki-avatar-hidden="1"] {
        opacity: 0 !important;
        color: transparent !important;
        background-image: none !important;
        -webkit-text-fill-color: transparent !important;
        visibility: hidden !important;
      }
      /* Pre-hide Google account photos in the top bar (before we find the node) */
      header img[src*="googleusercontent"],
      header img[src*="ggpht"],
      header img[src*="google.com/a/"],
      [role="banner"] img[src*="googleusercontent"],
      [role="banner"] img[src*="ggpht"] {
        opacity: 0 !important;
        visibility: hidden !important;
      }
      #${LOGO_ID} {
        z-index: 2147483646 !important;
      }
    `;
    (document.documentElement || document.head || document.body).appendChild(style);
  }

  injectEarlyHideStyle();
  if (document.documentElement) {
    // Create logo node ASAP (hidden until positioned)
    try {
      ensureLogoOverlay();
    } catch (_error) {}
  }
  function normalizeText(value) {
    return String(value || "")
      .replace(/\s+/g, " ")
      .trim()
      .toUpperCase();
  }

  function isVisible(element) {
    if (!(element instanceof Element)) return false;

    const rectangle = element.getBoundingClientRect();
    if (rectangle.width <= 0 || rectangle.height <= 0) return false;

    const style = getComputedStyle(element);
    return style.display !== "none" &&
      style.visibility !== "hidden" &&
      Number(style.opacity || 1) > 0;
  }

  function containsUltra(element) {
    if (!(element instanceof Element)) return false;

    const rendered = normalizeText(element.innerText || element.textContent);
    const accessible = normalizeText([
      element.getAttribute("aria-label"),
      element.getAttribute("title")
    ].filter(Boolean).join(" "));

    return rendered.includes("ULTRA") || accessible.includes("ULTRA");
  }

  function collectRoots() {
    const roots = [document];

    for (let index = 0; index < roots.length; index += 1) {
      for (const element of roots[index].querySelectorAll("*")) {
        if (element.shadowRoot) roots.push(element.shadowRoot);
      }
    }

    return roots;
  }

  function findClickableAncestor(label) {
    const selector = [
      "button",
      "a",
      "[role='button']",
      "[tabindex]",
      "[aria-haspopup]",
      "[aria-expanded]"
    ].join(",");

    const clickable = label.closest(selector);
    if (clickable && isVisible(clickable)) {
      const rectangle = clickable.getBoundingClientRect();
      if (rectangle.width <= 220 && rectangle.height <= 100) return clickable;
    }

    let fallback = label;
    let current = label.parentElement;

    for (let depth = 0; current && depth < 5; depth += 1) {
      const rectangle = current.getBoundingClientRect();
      if (rectangle.width > 220 || rectangle.height > 100 || !containsUltra(current)) break;

      fallback = current;
      const style = getComputedStyle(current);
      if (
        style.cursor === "pointer" ||
        current.hasAttribute("onclick") ||
        current.hasAttribute("aria-haspopup")
      ) {
        return current;
      }
      current = current.parentElement;
    }

    const rectangle = fallback.getBoundingClientRect();
    const style = getComputedStyle(fallback);
    const isActuallyClickable =
      style.cursor === "pointer" ||
      fallback.hasAttribute("onclick") ||
      fallback.hasAttribute("aria-haspopup") ||
      fallback.getAttribute("role") === "button" ||
      fallback instanceof HTMLButtonElement ||
      fallback instanceof HTMLAnchorElement;

    return isActuallyClickable &&
      rectangle.width <= 220 &&
      rectangle.height <= 100
      ? fallback
      : null;
  }

  function findProfileButton() {
    const candidates = [];

    for (const root of collectRoots()) {
      observeRoot(root);

      const elements = root.querySelectorAll(
        "button, [role='button'], [aria-label], [title], span, div"
      );

      for (const element of elements) {
        if (element.id === SHIELD_ID || !isVisible(element)) continue;

        const rectangle = element.getBoundingClientRect();
        if (rectangle.top < 0 || rectangle.top > HEADER_MAX_Y) continue;
        if (rectangle.left < window.innerWidth * 0.45) continue;
        // Never consider a page/card container. Locking a large container with
        // `inert` also disables every control below it and looks like a frozen UI.
        if (rectangle.width > 220 || rectangle.height > 100) continue;

        const rendered = normalizeText(element.innerText || element.textContent);
        const accessible = normalizeText([
          element.getAttribute("aria-label"),
          element.getAttribute("title")
        ].filter(Boolean).join(" "));

        const exact = rendered === "ULTRA";
        if (!rendered.includes("ULTRA") && !accessible.includes("ULTRA")) continue;

        const area = rectangle.width * rectangle.height;
        const score = (exact ? 0 : 100000) + rendered.length * 100 + area;
        const clickable = findClickableAncestor(element);
        if (clickable) candidates.push({ element: clickable, score });
      }
    }

    candidates.sort((left, right) => left.score - right.score);
    if (!candidates.length) return null;

    return candidates[0].element;
  }

  function createShield() {
    const element = document.createElement("div");
    element.id = SHIELD_ID;
    element.tabIndex = -1;
    element.title = "Account menu locked";
    element.setAttribute("aria-hidden", "true");

    const lockBadge = document.createElement("span");
    lockBadge.setAttribute("aria-hidden", "true");
    Object.assign(lockBadge.style, {
      position: "absolute",
      left: "-24px",
      top: "50%",
      transform: "translateY(-50%)",
      display: "flex",
      width: "20px",
      height: "20px",
      alignItems: "center",
      justifyContent: "center",
      border: "1px solid rgba(174, 151, 255, 0.7)",
      borderRadius: "7px",
      background: "linear-gradient(145deg, #5a3cc7, #2b1a70)",
      boxShadow: "0 0 10px rgba(132, 91, 255, 0.55)",
      color: "#ffffff",
      pointerEvents: "none"
    });

    const svgNamespace = "http://www.w3.org/2000/svg";
    const lockSvg = document.createElementNS(svgNamespace, "svg");
    lockSvg.setAttribute("viewBox", "0 0 24 24");
    lockSvg.setAttribute("width", "13");
    lockSvg.setAttribute("height", "13");
    lockSvg.setAttribute("aria-hidden", "true");

    const lockPath = document.createElementNS(svgNamespace, "path");
    lockPath.setAttribute("fill", "currentColor");
    lockPath.setAttribute(
      "d",
      "M17 8h-1V6a4 4 0 0 0-8 0v2H7a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-9a2 2 0 0 0-2-2Zm-7-2a2 2 0 1 1 4 0v2h-4V6Zm3 10.73V18h-2v-1.27a2 2 0 1 1 2 0Z"
    );

    lockSvg.appendChild(lockPath);
    lockBadge.appendChild(lockSvg);
    element.appendChild(lockBadge);

    Object.assign(element.style, {
      position: "fixed",
      display: "none",
      zIndex: "2147483647",
      margin: "0",
      padding: "0",
      border: "0",
      background: "rgba(0, 0, 0, 0.001)",
      pointerEvents: "auto",
      touchAction: "none",
      userSelect: "none",
      cursor: "not-allowed",
      boxSizing: "border-box",
      overflow: "visible"
    });

    document.body.appendChild(element);
    return element;
  }

  function findAvatarCircle(profileBtn) {
    const searchRoots = [];
    if (profileBtn) {
      searchRoots.push(profileBtn);
      if (profileBtn.parentElement) searchRoots.push(profileBtn.parentElement);
    }
    // Also scan whole header area for faster first paint
    if (document.body) searchRoots.push(document.body);

    let best = null;
    let bestScore = Infinity;

    for (const root of searchRoots) {
      const nodes = root.querySelectorAll("img, div, span, button, a");
      for (const el of nodes) {
        if (el.id === SHIELD_ID || el.id === LOGO_ID) continue;
        const alreadyHidden = el.getAttribute("data-FlowAki-avatar-hidden") === "1";
        if (!alreadyHidden && !isVisible(el)) {
          // Early CSS hides Google photos â€” still treat them as avatar candidates.
          const src =
            el instanceof HTMLImageElement ? String(el.currentSrc || el.src || "") : "";
          if (!/googleusercontent|ggpht/i.test(src)) continue;
          const probe = el.getBoundingClientRect();
          if (probe.width <= 0 || probe.height <= 0) continue;
        }

        const rectangle = el.getBoundingClientRect();
        if (rectangle.top < 0 || rectangle.top > HEADER_MAX_Y) continue;
        if (rectangle.left < window.innerWidth * 0.55) continue;
        if (rectangle.width < 22 || rectangle.width > 64) continue;
        if (Math.abs(rectangle.width - rectangle.height) > 8) continue;

        // Prefer rightmost circle (Google profile avatar next to ULTRA)
        const score = -rectangle.left + Math.abs(rectangle.width - 32) * 2;
        if (score < bestScore) {
          bestScore = score;
          best = el;
        }
      }
    }
    return best;
  }

  function hideGoogleAvatar(el) {
    if (!(el instanceof HTMLElement)) return;
    if (hiddenAvatar && hiddenAvatar !== el) {
      hiddenAvatar.removeAttribute("data-FlowAki-avatar-hidden");
    }
    hiddenAvatar = el;
    el.setAttribute("data-FlowAki-avatar-hidden", "1");
    // If the overlay is late by a frame, the node itself already shows FlowAki â€” not Gmail.
    if (el instanceof HTMLImageElement) {
      try {
        el.removeAttribute("srcset");
        el.srcset = "";
        if (el.getAttribute("src") !== logoUrl) el.src = logoUrl;
        el.alt = "FlowAki";
      } catch (_error) {}
    } else {
      el.style.setProperty("background-image", `url("${logoUrl}")`, "important");
      el.style.setProperty("background-size", "cover", "important");
      el.style.setProperty("background-position", "center", "important");
      el.style.setProperty("color", "transparent", "important");
      el.style.setProperty("-webkit-text-fill-color", "transparent", "important");
    }
  }

  function ensureLogoOverlay() {
    injectEarlyHideStyle();
    if (logoOverlay && logoOverlay.isConnected) return logoOverlay;

    const existing = document.getElementById(LOGO_ID);
    if (existing) {
      logoOverlay = existing;
      return logoOverlay;
    }

    const img = document.createElement("img");
    img.id = LOGO_ID;
    img.alt = "FlowAki";
    img.src = logoUrl;
    img.decoding = "sync";
    img.loading = "eager";
    img.setAttribute("aria-hidden", "true");
    Object.assign(img.style, {
      position: "fixed",
      display: "none",
      zIndex: "2147483646",
      margin: "0",
      padding: "0",
      border: "2px solid rgba(34, 211, 238, 0.55)",
      borderRadius: "50%",
      objectFit: "cover",
      background: "#0a1220",
      boxShadow: "0 0 12px rgba(6, 182, 212, 0.45)",
      pointerEvents: "none",
      boxSizing: "border-box",
    });
    (document.body || document.documentElement).appendChild(img);
    logoOverlay = img;
    return logoOverlay;
  }

  function positionLogoOverlay() {
    const overlay = ensureLogoOverlay();

    const avatar = findAvatarCircle(profileButton);
    if (!avatar && !profileButton) {
      overlay.style.display = "none";
      return;
    }

    let rectangle;
    if (avatar) {
      hideGoogleAvatar(avatar);
      rectangle = avatar.getBoundingClientRect();
    } else {
      const r = profileButton.getBoundingClientRect();
      const size = Math.min(36, r.height || 32);
      rectangle = {
        left: r.right - size - 4,
        top: r.top + (r.height - size) / 2,
        width: size,
        height: size,
      };
    }

    if (rectangle.width <= 0 || rectangle.height <= 0) {
      overlay.style.display = "none";
      return;
    }

    const size = Math.round(Math.max(rectangle.width, rectangle.height));
    overlay.style.left = `${Math.round(rectangle.left)}px`;
    overlay.style.top = `${Math.round(rectangle.top)}px`;
    overlay.style.width = `${size}px`;
    overlay.style.height = `${size}px`;
    overlay.style.display = "block";
  }

  function eventTouchesLockedArea(event) {
    const path = typeof event.composedPath === "function"
      ? event.composedPath()
      : [];

    const touchesShield = Boolean(shield) &&
      (event.target === shield || path.includes(shield));

    const targetIsNode = event.target instanceof Node;
    const touchesProfile = Boolean(profileButton) && targetIsNode &&
      (event.target === profileButton || profileButton.contains(event.target) || path.includes(profileButton));

    return touchesShield || touchesProfile;
  }

  function blockEvent(event) {
    if (!eventTouchesLockedArea(event)) return;

    if (event.cancelable) event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
  }

  function blockKeyboard(event) {
    if (!profileButton) return;

    const root = profileButton.getRootNode();
    const activeElement = root && "activeElement" in root
      ? root.activeElement
      : document.activeElement;

    const eventTargetIsNode = event.target instanceof Node;
    const activeIsNode = activeElement instanceof Node;
    const targetsProfile =
      (eventTargetIsNode && (event.target === profileButton || profileButton.contains(event.target))) ||
      (activeIsNode && (activeElement === profileButton || profileButton.contains(activeElement)));

    if (!targetsProfile) return;
    if (!["Enter", " ", "Spacebar", "ArrowDown"].includes(event.key)) return;

    if (event.cancelable) event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
    if (typeof profileButton.blur === "function") profileButton.blur();
  }

  function blockFocus(event) {
    if (!profileButton || !(event.target instanceof Node)) return;
    if (event.target !== profileButton && !profileButton.contains(event.target)) return;

    if (typeof event.target.blur === "function") event.target.blur();
    event.stopPropagation();
    event.stopImmediatePropagation();
  }

  function disableProfileButton(button) {
    if (profileButton && profileButton !== button) restoreProfileButton(profileButton);

    profileButton = button;
    if (!originalButtonState.has(button)) {
      originalButtonState.set(button, {
        ariaDisabled: button.getAttribute("aria-disabled"),
        locked: button.getAttribute("data-FlowAki-locked"),
        tabIndex: button.getAttribute("tabindex"),
        inert: "inert" in button ? button.inert : undefined,
        cursor: button.style.cursor
      });
    }
    button.setAttribute("aria-disabled", "true");
    button.setAttribute("data-FlowAki-locked", "true");
    button.tabIndex = -1;
    if ("inert" in button) button.inert = true;
    button.style.cursor = "not-allowed";
  }

  function restoreAttribute(element, name, value) {
    if (value === null) element.removeAttribute(name);
    else element.setAttribute(name, value);
  }

  function restoreProfileButton(button) {
    if (!(button instanceof HTMLElement)) return;
    const state = originalButtonState.get(button);
    if (!state) return;

    restoreAttribute(button, "aria-disabled", state.ariaDisabled);
    restoreAttribute(button, "data-FlowAki-locked", state.locked);
    restoreAttribute(button, "tabindex", state.tabIndex);
    if ("inert" in button && state.inert !== undefined) button.inert = state.inert;
    button.style.cursor = state.cursor;
    originalButtonState.delete(button);
  }

  function positionShield() {
    if (!shield || !profileButton || !isVisible(profileButton)) {
      if (shield) shield.style.display = "none";
      if (logoOverlay) logoOverlay.style.display = "none";
      return;
    }

    const rectangle = profileButton.getBoundingClientRect();
    const padding = 3;
    shield.style.left = `${Math.round(rectangle.left - padding)}px`;
    shield.style.top = `${Math.round(rectangle.top - padding)}px`;
    shield.style.width = `${Math.round(rectangle.width + padding * 2)}px`;
    shield.style.height = `${Math.round(rectangle.height + padding * 2)}px`;
    shield.style.borderRadius = getComputedStyle(profileButton).borderRadius || "12px";
    shield.style.display = "block";
    positionLogoOverlay();
  }

  function observeRoot(root) {
    if (observedRoots.has(root)) return;
    observedRoots.add(root);

    const observer = new MutationObserver((mutations) => {
      const meaningful = mutations.some((mutation) => {
        if (mutation.type === "characterData") return false;
        const target = mutation.target;
        return !shield || (target !== shield && !shield.contains(target));
      });
      if (meaningful) scheduleSync();
    });

    observer.observe(root, {
      childList: true,
      subtree: true,
      characterData: false,
      attributes: true,
      attributeFilter: ["class", "aria-label", "aria-expanded", "aria-haspopup"]
    });
    observers.push(observer);
  }

  function syncShield() {
    scheduled = false;
    if (stopped || !document.body) return;

    for (const root of collectRoots()) observeRoot(root);

    if (LOCK_PROFILE_MENU && (!shield || !shield.isConnected)) {
      shield = createShield();
    }

    const currentRectangle = profileButton
      ? profileButton.getBoundingClientRect()
      : null;
    const currentButtonIsValid = profileButton &&
      profileButton.isConnected &&
      isVisible(profileButton) &&
      containsUltra(profileButton) &&
      currentRectangle.top >= 0 &&
      currentRectangle.top <= HEADER_MAX_Y &&
      currentRectangle.left >= window.innerWidth * 0.45 &&
      currentRectangle.width <= 220 &&
      currentRectangle.height <= 100;

    if (!currentButtonIsValid) {
      if (profileButton) restoreProfileButton(profileButton);
      profileButton = null;
      profileButton = findProfileButton();
      if (LOCK_PROFILE_MENU && profileButton) {
        disableProfileButton(profileButton);
      }
    }

    if (!LOCK_PROFILE_MENU) {
      if (shield) shield.style.display = "none";
      // Always clear any leftover lock from older builds.
      if (profileButton && profileButton.getAttribute("data-FlowAki-locked") === "true") {
        restoreProfileButton(profileButton);
      }
      positionLogoOverlay();
      return;
    }

    positionShield();
  }

  function scheduleSync() {
    if (scheduled || stopped) return;
    scheduled = true;
    requestAnimationFrame(syncShield);
  }

  for (const eventName of blockedEvents) {
    if (!LOCK_PROFILE_MENU) break;
    document.addEventListener(eventName, blockEvent, {
      capture: true,
      passive: false
    });
  }

  if (LOCK_PROFILE_MENU) {
    document.addEventListener("keydown", blockKeyboard, {
      capture: true,
      passive: false
    });
    document.addEventListener("focusin", blockFocus, {
      capture: true,
      passive: false
    });
  }

  function start() {
    if (!document.documentElement) {
      window.setTimeout(start, 10);
      return;
    }
    injectEarlyHideStyle();
    ensureLogoOverlay();
    if (document.body) {
      observeRoot(document);
      scheduleSync();
      positionLogoOverlay();
    } else {
      window.setTimeout(start, 10);
      return;
    }
  }

  window.addEventListener("resize", scheduleSync, { passive: true });
  window.addEventListener("scroll", scheduleSync, { passive: true, capture: true });

  const intervalId = window.setInterval(scheduleSync, RESCAN_INTERVAL_MS);
  const logoSteadyId = window.setInterval(() => {
    if (stopped) return;
    positionLogoOverlay();
  }, LOGO_STEADY_INTERVAL_MS);

  // Boost: every frame for a few seconds after load so the real avatar never flashes.
  const logoBoostUntil = Date.now() + LOGO_BOOST_MS;
  function logoBoostTick() {
    if (stopped) return;
    positionLogoOverlay();
    if (Date.now() < logoBoostUntil) {
      window.requestAnimationFrame(logoBoostTick);
    }
  }
  window.requestAnimationFrame(logoBoostTick);

  window.addEventListener("pagehide", () => {
    stopped = true;
    window.clearInterval(intervalId);
    window.clearInterval(logoSteadyId);
    if (hiddenAvatar) hiddenAvatar.removeAttribute("data-FlowAki-avatar-hidden");
    if (profileButton) restoreProfileButton(profileButton);
    for (const observer of observers) observer.disconnect();
  }, { once: true });

  start();
})();
// Hide the Flow home-page history and expose only a New project action.
(function () {
  "use strict";

  const PRIVACY_SCREEN_ID = "FlowAki-new-project-only";
  const FLOW_HOME_PATH = "/fx/tools/flow";
  const USER_PROJECTS_KEY = "userProjects";
  const USER_PROJECT_META_KEY = "userProjectMeta";
  const PROJECT_CLAIM_EMAIL_KEY = "pendingProjectClaimEmail";
  const PROJECT_CLAIM_UNTIL_KEY = "pendingProjectClaimUntil";
  const CLAIM_EMAIL_SS = "FlowAki_claim_email";
  const CLAIM_UNTIL_SS = "FlowAki_claim_until";
  const OWNED_SS = "FlowAki_owned_projects";
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  let lastKnownUrl = "";
  let overlayMode = "home";
  let currentUserEmail = "";
  let ownedProjectIds = [];
  let ownedProjectMeta = {};

  function normalizePath(pathname) {
    return String(pathname || "").replace(/\/+$/, "") || "/";
  }

  function isFlowHomePage() {
    if (location.hostname !== "labs.google") return false;
    const path = normalizePath(location.pathname);
    return path === FLOW_HOME_PATH || path === FLOW_HOME_PATH + "/project";
  }

  function normalizedText(element) {
    return String(element && (element.innerText || element.textContent) || "")
      .replace(/\s+/g, " ")
      .trim()
      .toUpperCase();
  }

  function isVisible(element) {
    if (!(element instanceof HTMLElement)) return false;
    const rectangle = element.getBoundingClientRect();
    const style = getComputedStyle(element);
    return rectangle.width > 0 &&
      rectangle.height > 0 &&
      style.display !== "none" &&
      style.visibility !== "hidden";
  }

  function projectIdFromHref(href) {
    const raw = String(href || "").trim();
    if (!raw) return "";
    const projectMatch = raw.match(
      /\/project\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i
    );
    if (projectMatch) return projectMatch[1].toLowerCase();
    const pathMatch = raw.match(/\/fx\/tools\/flow\/project\/([^/?#]+)/i);
    if (pathMatch && pathMatch[1] && pathMatch[1].toLowerCase() !== "new") {
      return decodeURIComponent(pathMatch[1]);
    }
    try {
      const url = new URL(raw, location.origin);
      if (!/\/project/i.test(url.pathname + url.search)) return "";
      const q = String(url.searchParams.get("id") || url.searchParams.get("projectId") || "").trim();
      if (q) return q.toLowerCase();
    } catch (_error) {}
    return "";
  }

  function projectIdFromNode(el) {
    if (!(el instanceof Element)) return "";
    const attrs = [
      el.getAttribute("href"),
      el.getAttribute("data-href"),
      el.getAttribute("data-url"),
      el.getAttribute("aria-href"),
    ];
    for (const value of attrs) {
      const id = projectIdFromHref(value);
      if (id) return id;
    }
    if (el instanceof HTMLAnchorElement && el.href) {
      const id = projectIdFromHref(el.href);
      if (id) return id;
    }
    return "";
  }

  function readSessionClaim() {
    try {
      const email = String(sessionStorage.getItem(CLAIM_EMAIL_SS) || "").trim().toLowerCase();
      const until = Number(sessionStorage.getItem(CLAIM_UNTIL_SS) || 0);
      if (email && until > Date.now()) return { email, until };
    } catch (_error) {}
    return { email: "", until: 0 };
  }

  function writeSessionClaim(email, until) {
    try {
      sessionStorage.setItem(CLAIM_EMAIL_SS, email);
      sessionStorage.setItem(CLAIM_UNTIL_SS, String(until));
    } catch (_error) {}
  }

  function clearSessionClaim() {
    try {
      sessionStorage.removeItem(CLAIM_EMAIL_SS);
      sessionStorage.removeItem(CLAIM_UNTIL_SS);
    } catch (_error) {}
  }

  function readSessionOwned(email) {
    try {
      const raw = JSON.parse(sessionStorage.getItem(OWNED_SS) || "{}");
      if (raw && raw.email === email) {
        if (raw.meta && typeof raw.meta === "object") {
          ownedProjectMeta = Object.assign({}, normalizeMetaMap(raw.meta), ownedProjectMeta);
        }
        if (Array.isArray(raw.ids)) {
          return raw.ids.map((id) => String(id || "").toLowerCase()).filter(Boolean);
        }
      }
    } catch (_error) {}
    return [];
  }

  function writeSessionOwned(email, ids) {
    try {
      sessionStorage.setItem(OWNED_SS, JSON.stringify({ email, ids, meta: ownedProjectMeta }));
    } catch (_error) {}
  }

  function mergeOwned(email, ids) {
    const next = [];
    [].concat(ids || [], readSessionOwned(email)).forEach((id) => {
      const key = String(id || "").trim().toLowerCase();
      if (key && next.indexOf(key) < 0) next.push(key);
    });
    return next;
  }

  function normalizeMetaMap(raw) {
    const out = {};
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
    Object.keys(raw).forEach((id) => {
      const key = String(id || "").trim().toLowerCase();
      const item = raw[id] || {};
      if (!key) return;
      out[key] = {
        createdAt: Number(item.createdAt) || 0,
        title: String(item.title || "").trim(),
        img: String(item.img || "").trim(),
      };
    });
    return out;
  }

  function persistOwned(email) {
    if (!email) return;
    writeSessionOwned(email, ownedProjectIds);
    try {
      chrome.storage.local.get([USER_PROJECTS_KEY, USER_PROJECT_META_KEY], (data) => {
        const map = Object.assign({}, (data && data[USER_PROJECTS_KEY]) || {});
        const metaAll = Object.assign({}, (data && data[USER_PROJECT_META_KEY]) || {});
        map[email] = mergeOwned(email, ownedProjectIds.concat(map[email] || []));
        ownedProjectIds = map[email];
        metaAll[email] = Object.assign({}, metaAll[email] || {}, ownedProjectMeta);
        ownedProjectMeta = normalizeMetaMap(metaAll[email]);
        chrome.storage.local.set({
          [USER_PROJECTS_KEY]: map,
          [USER_PROJECT_META_KEY]: metaAll,
        });
      });
    } catch (_error) {}
  }

  function refreshUserProjectState(done) {
    try {
      chrome.storage.local.get(
        ["userEmail", "status", USER_PROJECTS_KEY, USER_PROJECT_META_KEY],
        (data) => {
          currentUserEmail = String((data && data.userEmail) || "").trim().toLowerCase();
          const map = (data && data[USER_PROJECTS_KEY]) || {};
          const list = currentUserEmail && Array.isArray(map[currentUserEmail]) ? map[currentUserEmail] : [];
          const allMeta = (data && data[USER_PROJECT_META_KEY]) || {};
          ownedProjectMeta = currentUserEmail ? normalizeMetaMap(allMeta[currentUserEmail]) : {};
          ownedProjectIds = mergeOwned(currentUserEmail, list);
          Object.keys(ownedProjectMeta).forEach((id) => {
            if (ownedProjectIds.indexOf(id) < 0) ownedProjectIds.push(id);
          });
          if (currentUserEmail) writeSessionOwned(currentUserEmail, ownedProjectIds);
          if (typeof done === "function") done();
        }
      );
    } catch (_error) {
      currentUserEmail = "";
      ownedProjectIds = [];
      ownedProjectMeta = {};
      if (typeof done === "function") done();
    }
  }

  function rememberProjectForCurrentUser(projectId, extra) {
    const id = String(projectId || "").trim().toLowerCase();
    const email = currentUserEmail || readSessionClaim().email;
    if (!id || !email) return;
    currentUserEmail = email;
    const already = ownedProjectIds.indexOf(id) >= 0;
    if (!already) {
      ownedProjectIds = mergeOwned(email, ownedProjectIds.concat([id]));
    }
    const prev = ownedProjectMeta[id] || {};
    const nextMeta = {
      createdAt: prev.createdAt || Number(extra && extra.createdAt) || Date.now(),
      title: String((extra && extra.title) || prev.title || "").trim(),
      img: String((extra && extra.img) || prev.img || "").trim(),
    };
    const unchanged =
      already &&
      nextMeta.createdAt === prev.createdAt &&
      nextMeta.title === prev.title &&
      nextMeta.img === prev.img;
    ownedProjectMeta[id] = nextMeta;
    if (unchanged) return;
    persistOwned(email);
  }

  function markPendingProjectClaim() {
    const until = Date.now() + 10 * 60 * 1000;
    const write = (email) => {
      if (!email) return;
      currentUserEmail = email;
      writeSessionClaim(email, until);
      try {
        chrome.storage.local.set({
          [PROJECT_CLAIM_EMAIL_KEY]: email,
          [PROJECT_CLAIM_UNTIL_KEY]: until,
        });
      } catch (_error) {}
    };
    const sessionEmail = readSessionClaim().email;
    if (currentUserEmail) write(currentUserEmail);
    else if (sessionEmail) write(sessionEmail);
    else refreshUserProjectState(() => write(currentUserEmail));
  }

  function claimProjectFromLocation() {
    const id = projectIdFromHref(location.href);
    if (!id) return;

    const apply = (email) => {
      if (!email) return;
      currentUserEmail = email;
      rememberProjectForCurrentUser(id);
      clearSessionClaim();
      try {
        chrome.storage.local.set({
          [PROJECT_CLAIM_EMAIL_KEY]: "",
          [PROJECT_CLAIM_UNTIL_KEY]: 0,
        });
      } catch (_error) {}
    };

    const session = readSessionClaim();
    const email = session.email || currentUserEmail;
    if (email) {
      apply(email);
      return;
    }
    refreshUserProjectState(() => {
      apply(currentUserEmail || readSessionClaim().email);
    });
  }

  function formatProjectDate(ms) {
    const date = new Date(Number(ms) || 0);
    if (!Number.isFinite(date.getTime()) || date.getTime() < 1) return "";
    const month = MONTHS[date.getMonth()] || "";
    let hours = date.getHours();
    const ampm = hours >= 12 ? "PM" : "AM";
    hours = hours % 12 || 12;
    const minutes = String(date.getMinutes()).padStart(2, "0");
    const hourText = String(hours).padStart(2, "0");
    return month + " " + date.getDate() + ", " + hourText + ":" + minutes + " " + ampm;
  }

  function parseNativeDate(text) {
    const match = String(text || "").match(
      /\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+(\d{1,2}),\s+(\d{1,2}):(\d{2})\s*(AM|PM)\b/i
    );
    if (!match) return 0;
    const month = MONTHS.findIndex((name) => name.toLowerCase() === match[1].toLowerCase());
    if (month < 0) return 0;
    let hours = Number(match[3]);
    const minutes = Number(match[4]);
    const ampm = match[5].toUpperCase();
    if (ampm === "PM" && hours < 12) hours += 12;
    if (ampm === "AM" && hours === 12) hours = 0;
    const year = new Date().getFullYear();
    const parsed = new Date(year, month, Number(match[2]), hours, minutes, 0, 0);
    const time = parsed.getTime();
    return Number.isFinite(time) ? time : 0;
  }

  function projectUrl(id) {
    return "https://labs.google/fx/tools/flow/project/" + id;
  }

  function nativeProjectMeta() {
    const map = {};
    document.querySelectorAll('a[href*="/project/"]').forEach((anchor) => {
      if (!(anchor instanceof HTMLElement)) return;
      if (anchor.closest("#" + PRIVACY_SCREEN_ID)) return;
      const id = projectIdFromNode(anchor);
      if (!id) return;
      let tile = anchor;
      for (let i = 0; i < 8 && tile.parentElement; i += 1) {
        const rect = tile.getBoundingClientRect();
        if (rect.width >= 180 && rect.height >= 110) break;
        tile = tile.parentElement;
      }
      const imgs = Array.from(tile.querySelectorAll("img"));
      let img = "";
      imgs.forEach((node) => {
        const src = node && node.currentSrc ? node.currentSrc : node && node.src;
        if (src && src.length > img.length) img = src;
      });
      const blob = String(tile.innerText || tile.textContent || "");
      let title = String(anchor.getAttribute("aria-label") || "").trim();
      if (!title) title = blob.trim().split("\n")[0];
      if (/^(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\b/i.test(title)) title = "";
      if (title.length > 48) title = title.slice(0, 45) + "...";
      map[id] = {
        id: id,
        href: anchor.href || projectUrl(id),
        title: title || "Project",
        img: img,
        createdAt: parseNativeDate(blob),
      };
    });
    return map;
  }

  function renderProjectsPanel(screen) {
    if (!screen) return;
    let panel = screen.querySelector("[data-FlowAki-projects-panel]");
    if (!panel) {
      panel = document.createElement("div");
      panel.setAttribute("data-FlowAki-projects-panel", "1");
      Object.assign(panel.style, {
        position: "absolute",
        left: "28px",
        right: "28px",
        top: "16px",
        bottom: "176px",
        overflow: "auto",
        display: "none",
        gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
        gap: "28px 22px",
        alignContent: "start",
        zIndex: "1",
        padding: "4px 4px 8px",
      });
      screen.appendChild(panel);
    }

    const show = overlayMode === "projects";
    panel.style.display = show ? "grid" : "none";
    if (!show) return;

    const native = nativeProjectMeta();
    let metaDirty = false;
    Object.keys(native).forEach((id) => {
      if (ownedProjectIds.indexOf(id) < 0) return;
      const prev = ownedProjectMeta[id] || {};
      const info = native[id] || {};
      const next = {
        createdAt: Number(prev.createdAt || info.createdAt || 0) || Date.now(),
        title: String(info.title || prev.title || "").trim(),
        img: String(info.img || prev.img || "").trim(),
      };
      if (
        next.createdAt !== prev.createdAt ||
        next.title !== prev.title ||
        next.img !== prev.img
      ) {
        ownedProjectMeta[id] = next;
        metaDirty = true;
      }
    });
    if (metaDirty && currentUserEmail) persistOwned(currentUserEmail);

    panel.innerHTML = "";
    if (!ownedProjectIds.length) {
      const empty = document.createElement("div");
      empty.textContent = "No projects yet. Use + New project to create one.";
      Object.assign(empty.style, {
        color: "#9aa0a6",
        fontSize: "15px",
        gridColumn: "1 / -1",
        padding: "24px 8px",
      });
      panel.appendChild(empty);
      return;
    }

    const ordered = ownedProjectIds.slice().sort((left, right) => {
      const leftAt = Number((ownedProjectMeta[left] && ownedProjectMeta[left].createdAt) || 0);
      const rightAt = Number((ownedProjectMeta[right] && ownedProjectMeta[right].createdAt) || 0);
      return rightAt - leftAt;
    });

    ordered.forEach((id) => {
      const stored = ownedProjectMeta[id] || {};
      const info = native[id] || {};
      const href = info.href || projectUrl(id);
      const img = info.img || stored.img || "";
      const createdAt = Number(stored.createdAt || info.createdAt || 0);
      const dateLabel = formatProjectDate(createdAt) || formatProjectDate(Date.now());

      const card = document.createElement("a");
      card.href = href;
      Object.assign(card.style, {
        display: "flex",
        flexDirection: "column",
        textDecoration: "none",
        color: "#e8eaed",
        background: "transparent",
        minWidth: "0",
      });

      const thumb = document.createElement(img ? "img" : "div");
      if (img) {
        thumb.src = img;
        thumb.alt = "";
      }
      Object.assign(thumb.style, {
        width: "100%",
        aspectRatio: "16 / 9",
        height: "auto",
        objectFit: "cover",
        display: "block",
        background: "#1f1f1f",
        borderRadius: "12px",
      });
      card.appendChild(thumb);

      const date = document.createElement("div");
      date.textContent = dateLabel;
      Object.assign(date.style, {
        marginTop: "10px",
        padding: "0 2px",
        fontSize: "13px",
        fontWeight: "400",
        lineHeight: "1.3",
        color: "#e8eaed",
        letterSpacing: "0.1px",
      });
      card.appendChild(date);
      card.addEventListener("click", (event) => {
        event.preventDefault();
        location.assign(href);
      });
      panel.appendChild(card);
    });
  }

  function findNativeNewProjectButton() {
    const candidates = [];
    const elements = document.querySelectorAll(
      "button, a, [role='button'], [tabindex], div, span"
    );

    for (const element of elements) {
      if (element.closest("#" + PRIVACY_SCREEN_ID) || !isVisible(element)) continue;
      const text = normalizedText(element);
      const isNewProject =
        text === "NEW PROJECT" ||
        text === "+ NEW PROJECT" ||
        text.endsWith(" NEW PROJECT");
      const isOpenWorkspace =
        text === "CREATE WITH GOOGLE FLOW" ||
        text === "OPEN FLOW WORKSPACE" ||
        text === "OPEN WORKSPACE";

      if (!isNewProject && !isOpenWorkspace) {
        continue;
      }

      const clickable = element.closest("button, a, [role='button'], [tabindex]") || element;
      const rectangle = clickable.getBoundingClientRect();
      candidates.push({
        element: clickable,
        score: rectangle.width * rectangle.height + text.length * 100
      });
    }

    candidates.sort((left, right) => left.score - right.score);
    return candidates.length ? candidates[0].element : null;
  }

  function positionActionRow(screen) {
    if (!screen) return;
    const row = screen.querySelector("[data-FlowAki-home-actions]");
    if (!row) return;

    Object.assign(row.style, {
      position: "absolute",
      left: "50%",
      right: "auto",
      top: "auto",
      bottom: "clamp(28px, 7vh, 72px)",
      transform: "translateX(-50%)",
      display: "flex",
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: "16px",
      zIndex: "2"
    });
  }

  function styleHomeActionButton(button) {
    Object.assign(button.style, {
      width: "192px",
      height: "128px",
      minWidth: "192px",
      minHeight: "128px",
      padding: "0",
      border: "1px solid rgba(255, 255, 255, 0.16)",
      borderRadius: "32px",
      background: "#474747",
      boxShadow: "none",
      color: "#e0e0e0",
      fontSize: "16px",
      fontWeight: "500",
      lineHeight: "1",
      letterSpacing: "-0.2px",
      cursor: "pointer",
      transition: "background 160ms ease, border-color 160ms ease"
    });
    button.addEventListener("mouseenter", () => {
      button.style.background = "#525252";
      button.style.borderColor = "rgba(255, 255, 255, 0.24)";
    });
    button.addEventListener("mouseleave", () => {
      button.style.background = "#474747";
      button.style.borderColor = "rgba(255, 255, 255, 0.16)";
    });
  }

  function createHomeActionButton(label, ariaLabel) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = label;
    button.setAttribute("aria-label", ariaLabel);
    styleHomeActionButton(button);
    return button;
  }

  function showProjectsOnOverlay() {
    overlayMode = "projects";
    const paint = () => {
      let screen = document.getElementById(PRIVACY_SCREEN_ID);
      if (!screen && document.body) {
        screen = createPrivacyScreen();
        document.body.appendChild(screen);
      }
      renderProjectsPanel(screen);
    };
    refreshUserProjectState(paint);
    window.setTimeout(paint, 600);
    window.setTimeout(paint, 1800);
  }

  function createPrivacyScreen() {
    const screen = document.createElement("section");
    screen.id = PRIVACY_SCREEN_ID;
    screen.setAttribute("aria-label", "Start a new Flow project");
    Object.assign(screen.style, {
      position: "fixed",
      left: "0",
      right: "0",
      top: "58px",
      bottom: "0",
      zIndex: "2147483000",
      background: "#000000",
      fontFamily: "Google Sans, Roboto, system-ui, -apple-system, sans-serif"
    });

    const row = document.createElement("div");
    row.setAttribute("data-FlowAki-home-actions", "1");

    const newProject = createHomeActionButton("+  New project", "Create a new project");
    newProject.addEventListener("click", () => {
      if (newProject.disabled) return;
      markPendingProjectClaim();
      newProject.textContent = "Openingâ€¦";
      newProject.disabled = true;
      let opened = false;

      const clickNative = () => {
        if (opened) return;
        opened = true;
        newProject.disabled = false;
        newProject.textContent = "+  New project";
        markPendingProjectClaim();
        const nativeButton = findNativeNewProjectButton();
        if (nativeButton) nativeButton.click();
      };

      try {
        chrome.runtime.sendMessage({ action: "PREPARE_NEW_PROJECT" }, () => {
          window.setTimeout(clickNative, 250);
        });
      } catch (_error) {
        clickNative();
        return;
      }
      window.setTimeout(clickNative, 1600);
    });

    const projects = createHomeActionButton("Projects", "Show your projects");
    projects.addEventListener("click", () => {
      showProjectsOnOverlay();
    });

    row.appendChild(newProject);
    row.appendChild(projects);
    screen.appendChild(row);
    window.requestAnimationFrame(() => {
      positionActionRow(screen);
      renderProjectsPanel(screen);
    });
    return screen;
  }

  function syncPrivacyScreen() {
    claimProjectFromLocation();
    const existing = document.getElementById(PRIVACY_SCREEN_ID);

    if (!isFlowHomePage()) {
      overlayMode = "home";
      if (existing) existing.remove();
      return;
    }

    if (!document.body) return;
    if (existing) {
      if (!existing.querySelector("[data-FlowAki-home-actions]")) {
        existing.remove();
        document.body.appendChild(createPrivacyScreen());
        return;
      }
      positionActionRow(existing);
      renderProjectsPanel(existing);
      return;
    }
    document.body.appendChild(createPrivacyScreen());
  }

  function watchLocation() {
    if (lastKnownUrl !== location.href) {
      lastKnownUrl = location.href;
      syncPrivacyScreen();
      return;
    }
    claimProjectFromLocation();
    if (isFlowHomePage() && document.body && !document.getElementById(PRIVACY_SCREEN_ID)) {
      syncPrivacyScreen();
    }
  }

  try {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== "local") return;
      if (!changes.userEmail && !changes[USER_PROJECTS_KEY] && !changes[USER_PROJECT_META_KEY]) return;
      refreshUserProjectState(() => {
        if (overlayMode === "projects") {
          renderProjectsPanel(document.getElementById(PRIVACY_SCREEN_ID));
        }
      });
    });
  } catch (_error) {}

  refreshUserProjectState(() => claimProjectFromLocation());
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", syncPrivacyScreen, { once: true });
  } else {
    syncPrivacyScreen();
  }

  window.setInterval(watchLocation, 1500);
})();

// Publish portal connection for Flow MAIN-world scripts (fake-models-main).
// Fake UI / LP rewrite only apply when extension is connected to the website.
// Stamp fake credits in the same frame the node is inserted so original never paints.
(function () {
  "use strict";
  if (!/labs\.google/i.test(location.hostname)) return;

  const DEFAULT_BALANCE = 45000;
  let portalOn = false;
  let creditTotal = String(DEFAULT_BALANCE);
  let creditObserver = null;

  function isFlowPage() {
    return /fx\/tools\/flow/i.test(location.href + location.pathname);
  }

  function todayKey() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  function normalizeCreditText(value) {
    return String(value || "").replace(/\s+/g, " ").trim();
  }

  function isNumberedCreditsLabel(text) {
    const t = normalizeCreditText(text);
    if (!t || t.length > 64) return false;
    if (/get\s*ai\s*credits|used when you|create\s*avatar|manage\s*membership|sign\s*out|\bai\s*credits\b/i.test(t)) {
      return false;
    }
    return /^\d[\d,]*\s*(google\s*flow\s*)?credits?$/i.test(t);
  }

  function isCreditsMarketingCopy(text) {
    const t = normalizeCreditText(text);
    if (!t) return false;
    if (isNumberedCreditsLabel(t) && /google\s*flow/i.test(t)) return false;
    return /get\s*ai\s*credits|used when you|\bai\s*credits\b/i.test(t);
  }

  function stampCreditLink(link) {
    if (!(link instanceof HTMLElement)) return;
    if (!portalOn) return;
    if (
      link.closest(
        '[role="dialog"], [role="menu"], [data-radix-menu-content], [data-radix-popper-content-wrapper]'
      )
    ) {
      return;
    }
    const href = link.getAttribute("href") || "";
    const creditHref = /flow_ai_credits_page/i.test(href);
    const label = normalizeCreditText(link.innerText || link.textContent || "");
    if (!creditHref && !isNumberedCreditsLabel(label)) return;
    if (isCreditsMarketingCopy(label) || (creditHref && label && !isNumberedCreditsLabel(label))) {
      link.setAttribute("data-FlowAki-credits-native", "1");
      link.removeAttribute("data-fake-total-credits");
      link.removeAttribute("data-fake-credits");
      return;
    }
    if (!isNumberedCreditsLabel(label) && !creditHref) return;
    if (!isNumberedCreditsLabel(label)) return;
    link.removeAttribute("data-FlowAki-credits-native");
    if (creditHref) {
      link.setAttribute("data-fake-total-credits", creditTotal);
      link.removeAttribute("data-fake-credits");
    } else {
      link.setAttribute("data-fake-credits", creditTotal);
      link.removeAttribute("data-fake-total-credits");
    }
  }

  function stampCreditTree(root) {
    if (!root) return;
    if (root instanceof HTMLElement && root.tagName === "A") stampCreditLink(root);
    if (!root.querySelectorAll) return;
    root.querySelectorAll("a").forEach(stampCreditLink);
  }

  function startCreditObserver() {
    if (creditObserver || !isFlowPage()) return;
    const root = document.documentElement || document.body;
    if (!root) return;
    stampCreditTree(root);
    creditObserver = new MutationObserver((records) => {
      if (!portalOn) return;
      for (const record of records) {
        if (record.type === "characterData") {
          const parent = record.target && record.target.parentElement;
          if (parent) stampCreditTree(parent);
          continue;
        }
        stampCreditTree(record.target);
        record.addedNodes.forEach((node) => stampCreditTree(node));
      }
    });
    creditObserver.observe(root, { childList: true, subtree: true, characterData: true });
  }

  function stopCreditObserver() {
    if (creditObserver) {
      creditObserver.disconnect();
      creditObserver = null;
    }
    document.querySelectorAll("[data-fake-total-credits], [data-fake-credits]").forEach((el) => {
      el.removeAttribute("data-fake-total-credits");
      el.removeAttribute("data-fake-credits");
    });
  }

  function applyPortalConnected(status) {
    try {
      portalOn = status === "connected";
      if (portalOn) {
        document.documentElement.setAttribute("data-FlowAki-portal-connected", "1");
        document.documentElement.removeAttribute("data-FlowAki-native");
        if (isFlowPage()) {
          startCreditObserver();
          stampCreditTree(document);
        }
      } else {
        document.documentElement.removeAttribute("data-FlowAki-portal-connected");
        document.documentElement.setAttribute("data-FlowAki-native", "1");
        stopCreditObserver();
      }
    } catch (_error) {}
  }

  function applyStoredBalance(data) {
    const today = todayKey();
    const storedDay = String((data && data.FlowAki_fake_balance_day) || "");
    if (storedDay && storedDay !== today) {
      creditTotal = String(DEFAULT_BALANCE);
      return;
    }
    const jinVal = Number(data && data.fakeBalance);
    const legacyVal = Number(data && data.FlowAki_fake_balance);
    const value = Number.isFinite(jinVal) && jinVal >= 0 ? jinVal : legacyVal;
    creditTotal = String(Math.max(0, Math.floor(Number.isFinite(value) && value >= 0 ? value : DEFAULT_BALANCE)));
  }

  try {
    chrome.storage.local.get(
      ["status", "fakeBalance", "FlowAki_fake_balance", "FlowAki_fake_balance_day"],
      (data) => {
        applyStoredBalance(data);
        applyPortalConnected(data && data.status);
      }
    );
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== "local") return;
      if (changes.status) applyPortalConnected(changes.status.newValue);
      if (changes.fakeBalance || changes.FlowAki_fake_balance || changes.FlowAki_fake_balance_day) {
        applyStoredBalance({
          fakeBalance: changes.fakeBalance ? changes.fakeBalance.newValue : creditTotal,
          FlowAki_fake_balance: changes.FlowAki_fake_balance
            ? changes.FlowAki_fake_balance.newValue
            : creditTotal,
          FlowAki_fake_balance_day: changes.FlowAki_fake_balance_day
            ? changes.FlowAki_fake_balance_day.newValue
            : todayKey(),
        });
        if (portalOn) stampCreditTree(document);
      }
    });
  } catch (_error) {
    applyPortalConnected("disconnected");
  }
})();

// Never hide Google's Lower Priority row. Hiding the selected native model
// disables Generate (orange i). Backend rewrite still maps to LP.
(function () {
  "use strict";

  const STYLE_ID = "FlowAki-hide-lower-priority-style";

  function clearLpHides() {
    document.querySelectorAll(
      "[data-hide-lp], [data-FlowAki-hide-lp], [data-FlowAki-hide-model]"
    ).forEach((el) => {
      el.removeAttribute("data-hide-lp");
      el.removeAttribute("data-FlowAki-hide-lp");
      el.removeAttribute("data-FlowAki-hide-model");
      el.removeAttribute("aria-hidden");
    });
    const style = document.getElementById(STYLE_ID);
    if (style) style.remove();
  }

  clearLpHides();
  window.setInterval(clearLpHides, 2000);
})();

// Portal auth â€” clients must sign in on /login; guests get no cookies
(function () {
  "use strict";

  const path = (location.pathname || "").replace(/\/+$/, "") || "/";
  const isLoginPage =
    path === "/login" ||
    path === "/signup" ||
    path.endsWith("/login") ||
    path.endsWith("/signup");

  function detectPortalAuth() {
    const bridge = document.getElementById("FlowAki-auth-bridge");

    if (bridge) {
      const isLoggedIn = bridge.getAttribute("data-logged-in") === "1";
      const email = bridge.getAttribute("data-email") || "";
      const days = bridge.getAttribute("data-days") || 0;
      const baseUrl = bridge.getAttribute("data-base-url") || location.origin;
      const realLogin = isLoggedIn && email.includes("@");

      try {
        chrome.runtime.sendMessage({
          action: "PORTAL_AUTH_DETECTED",
          isLoggedIn: realLogin,
          email,
          days,
          origin: baseUrl,
        });
      } catch (_error) {}
      return;
    }

    try {
      const raw = localStorage.getItem("FlowAki_session");
      if (!raw) {
        if (isLoginPage) {
          chrome.runtime.sendMessage({
            action: "PORTAL_AUTH_DETECTED",
            isLoggedIn: false,
            origin: location.origin,
          });
        }
        return;
      }
      const session = JSON.parse(raw);
      if (!session?.email) return;

      chrome.runtime.sendMessage({
        action: "PORTAL_AUTH_DETECTED",
        isLoggedIn: true,
        email: session.email,
        days: 14,
        origin: location.origin,
      });
    } catch (_error) {}
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", detectPortalAuth);
  } else {
    detectPortalAuth();
  }
  setInterval(detectPortalAuth, 2000);
})();

// Google Flow In-Page Cookie Switcher Widget (C1..C5)
(function () {
  "use strict";
  const hostname = location.hostname.toLowerCase();
  if (!hostname.includes("labs.google")) return;

  const WIDGET_ID = "FlowAki-cookie-switcher-widget";
  const FLOW_HOME_URL = "https://labs.google/fx/tools/flow";
  const FONT =
    'Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';

  function paintSlotSelection(widget, slotKey) {
    const next = String(slotKey || "C1");
    widget.dataset.activeSlot = next;
    const badgeLabel = widget.querySelector("[data-slot-badge-label]");
    if (badgeLabel) badgeLabel.textContent = next;
    widget.querySelectorAll("button[data-slot-key]").forEach((btn) => {
      const current = btn.dataset.slotKey === next;
      btn.style.background = current ? "rgba(34, 211, 238, 0.14)" : "transparent";
      btn.style.color = current ? "#ecfeff" : "#cbd5e1";
      btn.style.fontWeight = current ? "800" : "600";
      btn.style.cursor = current ? "default" : "pointer";
      const key = btn.querySelector("[data-slot-key-chip]");
      if (key) {
        key.style.background = current
          ? "linear-gradient(135deg, #22d3ee, #34d399)"
          : "rgba(255, 255, 255, 0.06)";
        key.style.color = current ? "#020617" : "#94a3b8";
      }
      const name = btn.querySelector("[data-slot-name]");
      if (name) name.style.color = current ? "#e2e8f0" : "#94a3b8";
      let check = btn.querySelector("[data-slot-check]");
      if (current && !check) {
        check = document.createElement("span");
        check.dataset.slotCheck = "1";
        check.textContent = "âœ“";
        Object.assign(check.style, {
          flexShrink: "0",
          color: "#22d3ee",
          fontSize: "11px",
          fontWeight: "800",
        });
        btn.appendChild(check);
      } else if (!current && check) {
        check.remove();
      }
    });
  }

  async function renderSwitcherWidget() {
    const existing = document.getElementById(WIDGET_ID);
    let storage;
    try {
      storage = await chrome.storage.local.get(["activeSlot", "availableSlots", "status"]);
    } catch (e) {
      return;
    }

    if (storage.status !== "connected") {
      if (existing) existing.remove();
      return;
    }

    const activeSlot = String(storage.activeSlot || "C1").toUpperCase();
    const availableSlots = Array.isArray(storage.availableSlots)
      ? storage.availableSlots
      : [{ key: "C1", name: "Session 1" }];
    const slotKeys = availableSlots
      .map((slot) => String((slot && slot.key) || "").toUpperCase())
      .filter(Boolean)
      .join(",");

    if (existing) {
      if (existing.dataset.slotKeys !== slotKeys) {
        existing.remove();
      } else {
        return;
      }
    }

    const widget = document.createElement("div");
    widget.id = WIDGET_ID;
    widget.dataset.activeSlot = activeSlot;
    widget.dataset.slotKeys = slotKeys;
    Object.assign(widget.style, {
      position: "fixed",
      bottom: "24px",
      right: "24px",
      zIndex: "2147483647",
      pointerEvents: "auto",
      isolation: "isolate",
      fontFamily: FONT,
      userSelect: "none",
    });
    widget.style.setProperty("z-index", "2147483647", "important");
    widget.style.setProperty("pointer-events", "auto", "important");

    const badge = document.createElement("button");
    badge.type = "button";
    badge.title = "Switch FlowAki session";
    Object.assign(badge.style, {
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      width: "56px",
      height: "56px",
      margin: "0",
      padding: "0",
      border: "1px solid rgba(255, 255, 255, 0.16)",
      borderRadius: "8px",
      background: "linear-gradient(135deg, #22d3ee, #34d399)",
      color: "#020617",
      fontFamily: FONT,
      fontSize: "16px",
      fontWeight: "900",
      letterSpacing: "-0.2px",
      cursor: "pointer",
      boxShadow: "0 0 18px rgba(34, 211, 238, 0.4)",
      transition: "transform 0.2s ease, box-shadow 0.2s ease",
    });

    const badgeLabel = document.createElement("span");
    badgeLabel.dataset.slotBadgeLabel = "1";
    badgeLabel.textContent = activeSlot;
    Object.assign(badgeLabel.style, {
      lineHeight: "1",
    });

    badge.appendChild(badgeLabel);

    badge.addEventListener("mouseenter", () => {
      badge.style.transform = "scale(1.05)";
      badge.style.boxShadow = "0 0 28px rgba(34, 211, 238, 0.6)";
    });
    badge.addEventListener("mouseleave", () => {
      badge.style.transform = "scale(1)";
      badge.style.boxShadow = "0 0 18px rgba(34, 211, 238, 0.4)";
    });

    const menu = document.createElement("div");
    menu.id = "FlowAki-cookie-menu";
    Object.assign(menu.style, {
      display: "none",
      position: "absolute",
      bottom: "64px",
      right: "0",
      width: "168px",
      flexDirection: "column",
      overflow: "hidden",
      borderRadius: "10px",
      border: "1px solid rgba(255, 255, 255, 0.1)",
      background: "rgba(8, 10, 18, 0.97)",
      backdropFilter: "blur(16px)",
      boxShadow: "0 12px 32px rgba(0, 0, 0, 0.5)",
    });

    const menuHead = document.createElement("div");
    menuHead.textContent = "Switch session";
    Object.assign(menuHead.style, {
      padding: "8px 10px 6px",
      color: "rgba(34, 211, 238, 0.8)",
      fontSize: "10px",
      fontWeight: "700",
      letterSpacing: "0.12em",
      textTransform: "uppercase",
    });
    menu.appendChild(menuHead);

    const list = document.createElement("div");
    Object.assign(list.style, {
      display: "flex",
      flexDirection: "column",
      gap: "2px",
      padding: "0 6px 6px",
    });

    availableSlots.forEach((slot) => {
      const item = document.createElement("button");
      item.type = "button";
      item.dataset.slotKey = String(slot.key || "").toUpperCase();
      const isCurrent = item.dataset.slotKey === activeSlot;
      Object.assign(item.style, {
        display: "flex",
        alignItems: "center",
        gap: "8px",
        width: "100%",
        margin: "0",
        padding: "6px 8px",
        border: "none",
        borderRadius: "6px",
        background: isCurrent ? "rgba(34, 211, 238, 0.14)" : "transparent",
        color: isCurrent ? "#ecfeff" : "#cbd5e1",
        fontFamily: FONT,
        fontSize: "12px",
        fontWeight: isCurrent ? "800" : "600",
        textAlign: "left",
        cursor: "pointer",
        transition: "background 0.15s ease",
      });

      const keyEl = document.createElement("span");
      keyEl.dataset.slotKeyChip = "1";
      keyEl.textContent = String(slot.key || "C1");
      Object.assign(keyEl.style, {
        flexShrink: "0",
        minWidth: "24px",
        padding: "2px 0",
        borderRadius: "4px",
        background: isCurrent
          ? "linear-gradient(135deg, #22d3ee, #34d399)"
          : "rgba(255, 255, 255, 0.06)",
        color: isCurrent ? "#020617" : "#94a3b8",
        fontSize: "10px",
        fontWeight: "800",
        letterSpacing: "-0.2px",
        textAlign: "center",
      });

      const nameEl = document.createElement("span");
      nameEl.dataset.slotName = "1";
      nameEl.textContent = String(slot.name || "Session");
      Object.assign(nameEl.style, {
        flex: "1",
        minWidth: "0",
        overflow: "hidden",
        textOverflow: "ellipsis",
        whiteSpace: "nowrap",
        color: isCurrent ? "#e2e8f0" : "#94a3b8",
        fontSize: "11px",
        fontWeight: "600",
      });

      item.appendChild(keyEl);
      item.appendChild(nameEl);

      if (isCurrent) {
        const check = document.createElement("span");
        check.dataset.slotCheck = "1";
        check.textContent = "âœ“";
        Object.assign(check.style, {
          flexShrink: "0",
          color: "#22d3ee",
          fontSize: "11px",
          fontWeight: "800",
        });
        item.appendChild(check);
      }

      item.addEventListener("mouseenter", () => {
        if (item.dataset.slotKey !== widget.dataset.activeSlot) {
          item.style.background = "rgba(255, 255, 255, 0.06)";
        }
      });
      item.addEventListener("mouseleave", () => {
        if (item.dataset.slotKey !== widget.dataset.activeSlot) {
          item.style.background = "transparent";
        }
      });

      list.appendChild(item);
    });

    list.addEventListener(
      "mousedown",
      (e) => {
        const item = e.target && e.target.closest ? e.target.closest("[data-slot-key]") : null;
        if (!item || !list.contains(item)) return;
        e.preventDefault();
        e.stopPropagation();
        const next = String(item.dataset.slotKey || "").toUpperCase();
        if (!next) return;
        paintSlotSelection(widget, next);
        badge.style.opacity = "0.7";
        menu.style.display = "none";
        chrome.storage.local.set({
          activeSlot: next,
          manualRequestedSlot: next,
        });
        chrome.runtime.sendMessage({ action: "SWITCH_COOKIE_SLOT", slot: next }, () => {
          badge.style.opacity = "1";
          try {
            location.replace(FLOW_HOME_URL);
          } catch (_error) {
            location.reload();
          }
        });
        window.setTimeout(() => {
          try {
            location.replace(FLOW_HOME_URL);
          } catch (_error) {
            location.reload();
          }
        }, 1800);
      },
      true
    );

    menu.appendChild(list);

    badge.addEventListener("click", (e) => {
      e.stopPropagation();
      menu.style.display = menu.style.display === "none" ? "flex" : "none";
    });

    document.addEventListener("click", (e) => {
      if (widget.contains(e.target)) return;
      menu.style.display = "none";
    });

    widget.appendChild(menu);
    widget.appendChild(badge);
    document.documentElement.appendChild(widget);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", renderSwitcherWidget);
  } else {
    renderSwitcherWidget();
  }
  setInterval(renderSwitcherWidget, 3000);
  try {
    chrome.runtime.onMessage.addListener((request, _sender, sendResponse) => {
      if (!request || request.action !== "FLOWBRIDGE_APPLY_SESSION") return;
      try {
        localStorage.clear();
        sessionStorage.clear();
        if (indexedDB && typeof indexedDB.databases === "function") {
          indexedDB.databases().then((dbs) => {
            (dbs || []).forEach((db) => {
              if (db && db.name) indexedDB.deleteDatabase(db.name);
            });
          }).catch(() => {});
        }
        if (navigator.serviceWorker && navigator.serviceWorker.getRegistrations) {
          navigator.serviceWorker.getRegistrations().then((regs) => {
            (regs || []).forEach((reg) => reg.unregister().catch(() => {}));
          }).catch(() => {});
        }
      } catch (_error) {}
      try {
        location.replace(FLOW_HOME_URL);
      } catch (_error) {
        location.href = FLOW_HOME_URL;
      }
      sendResponse({ ok: true });
      return false;
    });
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== "local" || !changes.activeSlot) return;
      const widget = document.getElementById(WIDGET_ID);
      if (!widget || widget.dataset.switching === "1") return;
      paintSlotSelection(widget, String(changes.activeSlot.newValue || "C1"));
    });
  } catch (_error) {}
})();

/** Player page only: hide "Describe your edits" bar. Runs even if paint misses it. */
(function () {
  "use strict";
  if (!/labs\.google/i.test(location.hostname)) return;
  if (!/fx\/tools\/flow/i.test(location.href + location.pathname)) return;

  const STYLE_ID = "FlowAki-player-edit-bar-hide";

  function inject() {
    recoverPageRoot();
    let style = document.getElementById(STYLE_ID);
    if (!(style instanceof HTMLStyleElement)) {
      style = document.createElement("style");
      style.id = STYLE_ID;
      (document.documentElement || document.head || document.body).appendChild(style);
    }
    style.textContent = `
      [data-FlowAki-hide-edit-composer='1']:not(html):not(body):not([data-FlowAki-model]):not(.FlowAki-settings-model-select):not(#FlowAki-dummy-model-menu){
        display:none!important;
        height:0!important;
        overflow:hidden!important;
        pointer-events:none!important;
      }
      [data-FlowAki-hide-extend='1']:not([data-FlowAki-model]){
        display:none!important;
        height:0!important;
        max-height:0!important;
        min-height:0!important;
        overflow:hidden!important;
        opacity:0!important;
        visibility:hidden!important;
        pointer-events:none!important;
        margin:0!important;
        padding:0!important;
        border:none!important;
      }
      [role='menuitem'][aria-label*='Extend' i],
      [role='option'][aria-label*='Extend' i],
      [role='menuitem'][title*='Extend' i],
      [role='option'][title*='Extend' i],
      [aria-label*='Extend (Veo' i],
      [title*='Extend (Veo' i],
      [aria-label*='Extend' i][aria-label*='Veo' i],
      [title*='Extend' i][title*='Veo' i]{
        display:none!important;
        pointer-events:none!important;
      }
      html[data-FlowAki-player='1'] [data-FlowAki-hide-player-credits='1']{
        display:none!important;
      }
    `;
  }

  function recoverPageRoot() {
    [document.documentElement, document.body].forEach((el) => {
      if (!(el instanceof HTMLElement)) return;
      el.removeAttribute("data-FlowAki-hide-edit-composer");
      el.removeAttribute("data-FlowAki-hide-extend");
      try {
        el.style.removeProperty("display");
        el.style.removeProperty("visibility");
        el.style.removeProperty("opacity");
        el.style.removeProperty("height");
        el.style.removeProperty("overflow");
      } catch (_e) {}
    });
  }

  function normalize(value) {
    return String(value || "").replace(/\s+/g, " ").trim();
  }

  function isPlayer() {
    const nodes = document.querySelectorAll("button, [role='button'], a, span");
    for (const el of nodes) {
      if (!(el instanceof HTMLElement)) continue;
      const text = normalize(el.innerText || el.getAttribute("aria-label") || "");
      if (text.length > 48) continue;
      if (!/hide\s*history|show\s*history/i.test(text)) continue;
      const r = el.getBoundingClientRect();
      if (r.width > 24 && r.top >= 0 && r.top < 140) return true;
    }
    return false;
  }

  function isDummyUi(el) {
    if (!el) return false;
    try {
      const root = el.getRootNode && el.getRootNode();
      if (
        root &&
        root.host &&
        (root.host.id === "FlowAki-dummy-model-menu" ||
          (root.host.classList && root.host.classList.contains("FlowAki-settings-model-select")))
      ) {
        return true;
      }
    } catch (_error) {}
    return Boolean(
      el.closest &&
        el.closest(
          "#FlowAki-dummy-model-menu, #FlowAki-dummy-model-list, #FlowAki-dummy-chip-label, .FlowAki-settings-model-select, [data-FlowAki-model]"
        )
    );
  }

  function climbBar(start) {
    let el = start;
    let best = start;
    for (let i = 0; i < 10 && el; i += 1) {
      if (!(el instanceof HTMLElement)) break;
      if (el === document.documentElement || el === document.body) break;
      const r = el.getBoundingClientRect();
      if (el !== start && (r.height < 24 || r.height > 180)) break;
      if (el !== start && r.width > window.innerWidth * 0.95) break;
      best = el;
      el = el.parentElement;
    }
    return best;
  }

  function findStart() {
    const all = document.querySelectorAll("textarea, input, [contenteditable='true'], span, div, p, label, button");
    for (const el of all) {
      if (!(el instanceof HTMLElement)) continue;
      if (isDummyUi(el)) continue;
      const ph = normalize(
        [el.getAttribute("placeholder"), el.getAttribute("aria-label"), el.getAttribute("data-placeholder")]
          .filter(Boolean)
          .join(" ")
      );
      const text = normalize(el.innerText || el.textContent || "");
      if (/describe\s*your\s*edits|select\s*a\s*clip\s*to\s*edit/i.test(ph)) return el;
      if (
        el.children.length <= 6 &&
        text.length <= 48 &&
        /describe\s*your\s*edits|select\s*a\s*clip\s*to\s*edit/i.test(text)
      ) {
        return el;
      }
    }
    for (const el of document.querySelectorAll("button, [role='button'], span, div")) {
      if (!(el instanceof HTMLElement)) continue;
      if (isDummyUi(el)) continue;
      const text = normalize(el.innerText || "");
      if (text.length > 36) continue;
      if (!/omni\s*flash/i.test(text)) continue;
      const r = el.getBoundingClientRect();
      if (r.top > window.innerHeight * 0.52 && r.height <= 72) return el;
    }
    return null;
  }

  function isExtendRowText(text) {
    const value = normalize(text);
    if (!value || value.length > 140) return false;
    if (/add\s*clip/i.test(value)) return false;
    if (!/extend/i.test(value)) return false;
    return /veo|omni|lite|3\.1/i.test(value) || /^[\W_]*extend\b/i.test(value);
  }

  function hideExtendRow(el) {
    if (!(el instanceof HTMLElement)) return;
    if (el === document.documentElement || el === document.body) return;
    if (el.closest("#FlowAki-dummy-model-menu, #FlowAki-dummy-chip-label, .FlowAki-settings-model-select")) return;
    if (el.closest("[data-FlowAki-hide-extend='1']")) return;
    const labels = [
      el.getAttribute("aria-label"),
      el.getAttribute("title"),
      el.innerText,
    ];
    if (!labels.some((label) => isExtendRowText(label))) return;
    let row = el;
    for (let i = 0; i < 8 && row.parentElement; i += 1) {
      const parent = row.parentElement;
      const parentText = normalize(parent.innerText || "");
      if (/add\s*clip/i.test(parentText)) break;
      if (parentText.length > 180) break;
      if (parent.getBoundingClientRect().height > 100) break;
      row = parent;
    }
    if (!(row instanceof HTMLElement)) return;
    if (/add\s*clip/i.test(normalize(row.innerText || row.getAttribute("aria-label") || ""))) return;
    row.setAttribute("data-FlowAki-hide-extend", "1");
    row.style.setProperty("display", "none", "important");
    row.style.setProperty("visibility", "hidden", "important");
    row.style.setProperty("pointer-events", "none", "important");
    row.setAttribute("aria-hidden", "true");
  }

  function hideExtend(root) {
    const scope = root instanceof Element ? root : document;
    if (scope instanceof HTMLElement) hideExtendRow(scope);
    const list = scope.querySelectorAll
      ? scope.querySelectorAll(
          '[aria-label*="Extend" i], [title*="Extend" i], button, [role="button"], [role="menuitem"], [role="option"], li, span, div'
        )
      : [];
    for (const el of list) hideExtendRow(el);
  }

  function hidePlayerComposer() {
    recoverPageRoot();
    document.querySelectorAll("#FlowAki-dummy-model-menu [data-FlowAki-hide-edit-composer], .FlowAki-settings-model-select [data-FlowAki-hide-edit-composer], [data-FlowAki-model][data-FlowAki-hide-edit-composer]").forEach((el) => {
      if (!(el instanceof HTMLElement)) return;
      el.removeAttribute("data-FlowAki-hide-edit-composer");
      el.style.removeProperty("display");
    });
    if (!isPlayer()) return;
    const start = findStart();
    if (!start || isDummyUi(start)) return;
    const tagged = start.closest("[data-FlowAki-hide-edit-composer='1']");
    const bar = tagged || climbBar(start);
    if (!(bar instanceof HTMLElement) || isDummyUi(bar)) return;
    if (bar === document.documentElement || bar === document.body) return;
    const box = bar.getBoundingClientRect();
    if (box.height < 24 || box.height > 180) return;
    if (box.width > window.innerWidth * 0.95) return;
    const page = normalize(bar.innerText || "");
    if (/what\s*do\s*you\s*want\s*to\s*create/i.test(page)) return;
    if (/omni\s*flash|veo\s*3\.1/i.test(page) && /lite|fast|quality/i.test(page)) return;
    bar.setAttribute("data-FlowAki-hide-edit-composer", "1");
    bar.style.setProperty("display", "none", "important");
  }

  function maybeHideComposerFrom(node) {
    if (!(node instanceof HTMLElement) || isDummyUi(node)) return;
    if (node.closest("[data-FlowAki-hide-edit-composer='1']")) return;
    const ph = normalize(
      [node.getAttribute("placeholder"), node.getAttribute("aria-label"), node.getAttribute("data-placeholder")]
        .filter(Boolean)
        .join(" ")
    );
    const text = normalize(node.innerText || "");
    if (/select\s*a\s*clip\s*to\s*edit|describe\s*your\s*edits/i.test(ph) || (text.length <= 48 && /select\s*a\s*clip\s*to\s*edit|describe\s*your\s*edits/i.test(text))) {
      hidePlayerComposer();
      return;
    }
    try {
      if (
        node.querySelector(
          "[placeholder*='Select a clip to edit' i], [aria-label*='Select a clip to edit' i], [placeholder*='Describe your edits' i], [aria-label*='Describe your edits' i]"
        )
      ) {
        hidePlayerComposer();
      }
    } catch (_e) {}
  }

  function onMutations(records) {
    for (const record of records) {
      if (record.type === "characterData" && record.target && record.target.parentElement) {
        hideExtendRow(record.target.parentElement);
        maybeHideComposerFrom(record.target.parentElement);
      }
      for (const node of record.addedNodes) {
        if (node.nodeType === 1) {
          hideExtend(node);
          maybeHideComposerFrom(node);
        } else if (node.parentElement) {
          hideExtendRow(node.parentElement);
          maybeHideComposerFrom(node.parentElement);
        }
      }
    }
  }

  inject();
  hideExtend(document);
  hidePlayerComposer();

  const observer = new MutationObserver(onMutations);
  observer.observe(document.documentElement, {
    childList: true,
    subtree: true,
    characterData: true,
  });

  function tick() {
    inject();
    hideExtend(document);
    hidePlayerComposer();
    if (!isPlayer()) return;
    try {
      document.documentElement.setAttribute("data-FlowAki-player", "1");
    } catch (_e) {}
  }

  tick();
  window.setInterval(tick, 200);
  document.addEventListener("DOMContentLoaded", tick);
})();



