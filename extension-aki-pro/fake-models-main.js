/**
 * MAIN world: rewrite Flow generate videoModelKey to Lower Priority.
 *
 * Proven working id: veo_3_1_i2v_lite_low_priority
 * Never send kebab "veo-3.1-lite-low-priority" (generate Failed).
 * Never invent Omni→Veo keys (also Failed).
 * Never rebuild fetch(Request) unless init.body is a JSON string.
 *
 * Gated by data-flowdoverz-portal-connected.
 */
(function () {
  "use strict";

  if (!/labs\.google/i.test(location.hostname)) return;

  const LP_I2V = "veo_3_1_i2v_lite_low_priority";
  const LP_I2V_ENUM = "VEO_3_1_I2V_LITE_LOW_PRIORITY";

  function isPortalConnected() {
    try {
      return document.documentElement.getAttribute("data-flowdoverz-portal-connected") === "1";
    } catch (_error) {
      return false;
    }
  }

  function dummySelectFromEvent(event) {
    const path = typeof event.composedPath === "function" ? event.composedPath() : [];
    for (let i = 0; i < path.length; i += 1) {
      const node = path[i];
      if (!(node instanceof Element)) continue;
      if (node.id === "flowdoverz-dummy-model-menu") return node;
      if (node.id === "flowdoverz-dummy-model-list") {
        return document.getElementById("flowdoverz-dummy-model-menu");
      }
      if (node.classList && node.classList.contains("flowdoverz-settings-model-select")) return node;
    }
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return null;
    try {
      const root = target.getRootNode && target.getRootNode();
      if (root && root.host && root.host.id === "flowdoverz-dummy-model-menu") return root.host;
    } catch (_error) {}
    if (target.closest && target.closest("#flowdoverz-dummy-model-list")) {
      return document.getElementById("flowdoverz-dummy-model-menu");
    }
    if (!target.closest) return null;
    return target.closest("#flowdoverz-dummy-model-menu, .flowdoverz-settings-model-select");
  }

  function dummyRoot(wrap) {
    if (!(wrap instanceof HTMLElement)) return null;
    return wrap.shadowRoot || wrap;
  }

  function dummyMenuEl(wrap) {
    const root = dummyRoot(wrap);
    return root ? root.querySelector(".fd-sp-model-menu") : null;
  }

  function dockMainDummyMenu(wrap, open) {
    if (!(wrap instanceof HTMLElement)) return;
    const root = dummyRoot(wrap);
    if (!root) return;
    document.querySelectorAll("#flowdoverz-dummy-model-list").forEach((floating) => {
      if (!(floating instanceof HTMLElement)) return;
      floating.removeAttribute("id");
      floating.style.setProperty("position", "relative", "important");
      floating.style.setProperty("top", "auto", "important");
      floating.style.setProperty("left", "auto", "important");
      if (floating.parentNode !== root) root.appendChild(floating);
    });
    const menu = root.querySelector(".fd-sp-model-menu");
    if (!(menu instanceof HTMLElement)) return;
    wrap.style.setProperty("overflow", "visible", "important");
    wrap.style.setProperty("z-index", "2147483646", "important");
    if (!open) {
      menu.style.setProperty("display", "none", "important");
      wrap.style.setProperty("height", "36px", "important");
      return;
    }
    wrap.style.setProperty("height", "auto", "important");
    wrap.style.setProperty("min-height", "36px", "important");
    menu.style.setProperty("display", "flex", "important");
    menu.style.setProperty("flex-direction", "column", "important");
    menu.style.setProperty("position", "relative", "important");
    menu.style.setProperty("top", "auto", "important");
    menu.style.setProperty("left", "auto", "important");
    menu.style.setProperty("right", "auto", "important");
    menu.style.setProperty("width", "100%", "important");
    menu.style.setProperty("margin-top", "6px", "important");
    menu.style.setProperty("min-height", "0", "important");
    menu.style.setProperty("padding", "6px", "important");
    menu.style.setProperty("background", "#1f1f1f", "important");
    menu.style.setProperty("background-color", "#1f1f1f", "important");
    menu.style.setProperty("overflow", "visible", "important");
    menu.querySelectorAll("svg").forEach((el) => {
      el.setAttribute("width", "18");
      el.setAttribute("height", "18");
      el.style.setProperty("width", "18px", "important");
      el.style.setProperty("height", "18px", "important");
    });
  }

  function dummyContains(wrap, node) {
    if (!(wrap instanceof HTMLElement) || !(node instanceof Node)) return false;
    if (wrap === node || wrap.contains(node)) return true;
    return Boolean(wrap.shadowRoot && wrap.shadowRoot.contains(node));
  }

  function dummyPickNameFromEvent(event) {
    const path = typeof event.composedPath === "function" ? event.composedPath() : [];
    for (let i = 0; i < path.length; i += 1) {
      const node = path[i];
      if (!(node instanceof Element)) continue;
      const name = node.getAttribute("data-flowdoverz-model");
      if (name) return name;
    }
    return "";
  }

  function applyMainDummyPick(wrap, name) {
    if (!(wrap instanceof HTMLElement) || !name) return;
    dummyPickedAtMain = Date.now();
    const root = dummyRoot(wrap);
    const labelEl = root && root.querySelector(".fd-sp-model-label");
    if (labelEl) labelEl.textContent = name;
    if (root) {
      root.querySelectorAll("[data-flowdoverz-model]").forEach((btn) => {
        if (!(btn instanceof Element)) return;
        if (btn.getAttribute("data-flowdoverz-model") === name) btn.setAttribute("data-active", "true");
        else btn.removeAttribute("data-active");
      });
    }
    setMainDummyOpen(wrap, false);
    try {
      document.documentElement.setAttribute("data-flowdoverz-dummy-model", name);
      document.documentElement.dispatchEvent(
        new CustomEvent("flowdoverz-dummy-pick", { bubbles: true, composed: true, detail: { name } })
      );
    } catch (_error) {}
  }

  let dummyOpenedAtMain = 0;
  let dummyPickedAtMain = 0;
  const DUMMY_ROWS = ["Low Priority"];
  const DUMMY_SPEAKER =
    '<svg class="fd-ms-icon" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/></svg>';

  function ensureMainDummyRows(wrap) {
    const menu = dummyMenuEl(wrap);
    if (!(menu instanceof HTMLElement)) return;
    DUMMY_ROWS.forEach((name, index) => {
      let btn = null;
      const buttons = menu.querySelectorAll("[data-flowdoverz-model]");
      for (let i = 0; i < buttons.length; i += 1) {
        if (buttons[i].getAttribute("data-flowdoverz-model") === name) {
          btn = buttons[i];
          break;
        }
      }
      if (!(btn instanceof HTMLElement)) {
        btn = document.createElement("button");
        btn.type = "button";
        btn.setAttribute("data-flowdoverz-model", name);
        btn.setAttribute("data-fd-keep", "1");
        const span = document.createElement("span");
        span.textContent = name;
        btn.innerHTML = DUMMY_SPEAKER;
        btn.appendChild(span);
        menu.appendChild(btn);
      }
      btn.removeAttribute("hidden");
      btn.removeAttribute("data-flowdoverz-hide-model");
      btn.removeAttribute("data-hide-lp");
      btn.removeAttribute("data-flowdoverz-hide-extend");
      btn.removeAttribute("data-flowdoverz-hide-edit-composer");
      btn.style.setProperty("display", "flex", "important");
      btn.style.setProperty("visibility", "visible", "important");
      btn.style.setProperty("opacity", "1", "important");
      btn.style.setProperty("height", "auto", "important");
      btn.style.setProperty("max-height", "none", "important");
      btn.style.setProperty("min-height", "40px", "important");
      btn.style.setProperty("overflow", "visible", "important");
      btn.style.setProperty("pointer-events", "auto", "important");
      if (menu.children[index] !== btn) menu.insertBefore(btn, menu.children[index] || null);
    });
    Array.from(menu.children).forEach((child) => {
      if (!(child instanceof HTMLElement)) return;
      const model = child.getAttribute("data-flowdoverz-model");
      if (model && model !== "Low Priority") child.remove();
    });
  }

  function setMainDummyOpen(wrap, open) {
    if (!(wrap instanceof HTMLElement)) return;
    const menu = dummyMenuEl(wrap);
    try {
      if (open) document.documentElement.setAttribute("data-flowdoverz-dummy-menu-open", "1");
      else document.documentElement.removeAttribute("data-flowdoverz-dummy-menu-open");
    } catch (_error) {}
    if (open) {
      dummyOpenedAtMain = Date.now();
      wrap.setAttribute("data-open", "1");
      wrap.style.setProperty("overflow", "visible", "important");
      wrap.style.setProperty("height", "auto", "important");
      wrap.style.setProperty("min-height", "36px", "important");
      wrap.style.setProperty("z-index", "2147483646", "important");
      ensureMainDummyRows(wrap);
      dockMainDummyMenu(wrap, true);
      const shown = dummyMenuEl(wrap);
      if (shown instanceof HTMLElement) {
        shown.querySelectorAll("button[data-flowdoverz-model]").forEach((btn) => {
          if (!(btn instanceof HTMLElement)) return;
          btn.removeAttribute("data-flowdoverz-hide-extend");
          btn.removeAttribute("data-flowdoverz-hide-edit-composer");
          btn.style.setProperty("display", "flex", "important");
          btn.style.setProperty("visibility", "visible", "important");
          btn.style.setProperty("opacity", "1", "important");
          btn.style.setProperty("height", "auto", "important");
          btn.style.setProperty("max-height", "none", "important");
          btn.style.setProperty("min-height", "40px", "important");
          btn.style.setProperty("overflow", "visible", "important");
        });
      }
    } else {
      wrap.removeAttribute("data-open");
      wrap.removeAttribute("data-fd-off");
      dockMainDummyMenu(wrap, false);
      if (settingsLooksOpen()) {
        wrap.style.setProperty("display", "block", "important");
        wrap.style.setProperty("visibility", "visible", "important");
        wrap.style.setProperty("opacity", "1", "important");
        wrap.style.setProperty("height", "36px", "important");
        wrap.style.setProperty("min-height", "36px", "important");
        wrap.style.setProperty("z-index", "2147483000", "important");
        wrap.style.setProperty("pointer-events", "auto", "important");
      }
    }
    try {
      window.dispatchEvent(
        new CustomEvent("flowdoverz-dummy-toggle", { bubbles: true, detail: { open: !!open } })
      );
    } catch (_error) {}
  }

  function dummyHitInEvent(wrap, event) {
    if (!(wrap instanceof HTMLElement)) return false;
    const path = typeof event.composedPath === "function" ? event.composedPath() : [];
    for (let i = 0; i < path.length; i += 1) {
      const node = path[i];
      if (node === wrap) return true;
      if (wrap.shadowRoot && node && wrap.shadowRoot.contains(node)) return true;
    }
    return false;
  }

  function findComposerGenerateButton() {
    const dummy = document.getElementById("flowdoverz-dummy-model-menu");
    const buttons = document.querySelectorAll("button, [role='button']");
    let best = null;
    for (const el of buttons) {
      if (!(el instanceof HTMLElement)) continue;
      if (dummy && (el === dummy || dummy.contains(el))) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 28 || r.width > 72 || r.height < 28 || r.height > 72) continue;
      if (Math.abs(r.width - r.height) > 14) continue;
      if (r.top < window.innerHeight * 0.42 || r.bottom < 40) continue;
      const icon = el.querySelector && el.querySelector(".google-symbols, i, svg");
      const blob = [
        el.getAttribute("aria-label"),
        el.getAttribute("title"),
        el.innerText,
        icon && (icon.textContent || icon.getAttribute("aria-label")),
      ]
        .filter(Boolean)
        .join(" ");
      if (!/arrow_forward|send|submit|generate|info|priority_high/i.test(blob)) continue;
      best = el;
    }
    return best;
  }

  function eventOnGenerate(event) {
    const gen = findComposerGenerateButton();
    if (!(gen instanceof HTMLElement) || event.clientX == null) return false;
    const r = gen.getBoundingClientRect();
    return (
      event.clientX >= r.left - 2 &&
      event.clientX <= r.right + 2 &&
      event.clientY >= r.top - 2 &&
      event.clientY <= r.bottom + 2
    );
  }

  function isGenerateLikeEvent(event) {
    if (eventOnGenerate(event)) return true;
    const path = typeof event.composedPath === "function" ? event.composedPath() : [];
    for (let i = 0; i < path.length; i += 1) {
      const node = path[i];
      if (!(node instanceof Element)) continue;
      const label = [
        node.getAttribute && node.getAttribute("aria-label"),
        node.getAttribute && node.getAttribute("title")
      ]
        .filter(Boolean)
        .join(" ");
      if (/arrow_forward|send/i.test(label) && !/flowdoverz-dummy/i.test(node.id || "")) return true;
      if (node.id === "flowdoverz-dummy-model-menu") continue;
    }
    return false;
  }

  function onDummyDismissGuard(event) {
    if (!isPortalConnected()) return;
    if (eventOnGenerate(event) || isGenerateLikeEvent(event)) return;
    const wrap = dummySelectFromEvent(event);
    if (!(wrap instanceof HTMLElement)) return;
    if (wrap.getAttribute("data-fd-off") === "1") return;
    if (!dummyHitInEvent(wrap, event)) return;

    event.stopImmediatePropagation();
    event.stopPropagation();
    if (event.cancelable) event.preventDefault();

    if (event.type !== "pointerdown" && event.type !== "mousedown" && event.type !== "touchstart") {
      return;
    }

    const name = dummyPickNameFromEvent(event);
    if (name) {
      applyMainDummyPick(wrap, name);
      return;
    }
    if (Date.now() - dummyPickedAtMain < 500) return;
    if (wrap.getAttribute("data-open") === "1") {
      if (Date.now() - dummyOpenedAtMain < 400) return;
      setMainDummyOpen(wrap, false);
      return;
    }
    setMainDummyOpen(wrap, true);
  }

  ["pointerdown", "mousedown", "mouseup", "pointerup", "click", "touchstart", "touchend"].forEach((type) => {
    window.addEventListener(type, onDummyDismissGuard, true);
    document.addEventListener(type, onDummyDismissGuard, true);
  });

  function isModelKeyField(key) {
    return (
      typeof key === "string" &&
      /^(videoModelKey|modelKey|video_model_key|model_key|videoModel|model)$/i.test(key)
    );
  }

  function toLpVideoModelKey(value) {
    if (typeof value !== "string" || !value) return value;
    const raw = value.trim();
    if (!raw || raw.length > 120 || /\s/.test(raw)) return raw;
    if (/upsampler|upsample|gem_pix|imagen|nano_banana/i.test(raw)) return raw;
    const isEnum = /^[A-Z][A-Z0-9_]*$/.test(raw);
    // Dummy Omni Flash is visual only — Ingredients video generate uses LP.
    if (/omni/i.test(raw)) return isEnum ? LP_I2V_ENUM : LP_I2V;
    if (/low_priority|ultra_relaxed/i.test(raw) && /^veo/i.test(raw)) return raw;

    let k = isEnum ? raw.toLowerCase() : raw;
    if (k.includes("-") && /^veo/i.test(k)) {
      k = k.replace(/^veo-3\.1-/i, "veo_3_1_").replace(/-/g, "_");
    }
    if (!/^veo_\d/i.test(k)) return raw;

    // Always use the proven 0-credit LP id. Extra _portrait/_fl suffixes 404.
    return isEnum ? LP_I2V_ENUM : LP_I2V;
  }

  function rewriteObject(value, depth, ctx) {
    if (depth > 16 || value == null) return value;
    if (typeof value === "string") return value;
    if (Array.isArray(value)) {
      for (let i = 0; i < value.length; i += 1) rewriteObject(value[i], depth + 1, ctx);
      return value;
    }
    if (typeof value !== "object") return value;
    for (const key of Object.keys(value)) {
      const child = value[key];
      if (typeof child === "string" && isModelKeyField(key)) {
        const next = toLpVideoModelKey(child);
        if (next !== child) {
          value[key] = next;
          ctx.changed = true;
        }
        continue;
      }
      if (child && typeof child === "object") rewriteObject(child, depth + 1, ctx);
    }
    return value;
  }

  function rewriteJsonText(text) {
    if (typeof text !== "string" || text.length < 8) return text;
    if (!/videoModelKey|modelKey|video_model_key|videoModel/i.test(text)) return text;
    if (!/veo_|VEO_|veo-|omni|lite|fast|quality|priority/i.test(text)) return text;
    const trimmed = text.trim();
    if (!(trimmed.startsWith("{") || trimmed.startsWith("["))) return text;
    try {
      const parsed = JSON.parse(trimmed);
      const ctx = { changed: false };
      rewriteObject(parsed, 0, ctx);
      if (!ctx.changed) return text;
      return JSON.stringify(parsed);
    } catch (_error) {
      return text;
    }
  }

  function rewriteBody(body) {
    if (!isPortalConnected() || body == null) return body;
    if (typeof body === "string") return rewriteJsonText(body);
    if (typeof FormData !== "undefined" && body instanceof FormData) return body;
    if (typeof Blob !== "undefined" && body instanceof Blob) return body;
    if (typeof ArrayBuffer !== "undefined" && body instanceof ArrayBuffer) return body;
    if (typeof Uint8Array !== "undefined" && body instanceof Uint8Array) return body;
    if (typeof body === "object") {
      try {
        const ctx = { changed: false };
        rewriteObject(body, 0, ctx);
      } catch (_error) {}
    }
    return body;
  }

  function shouldTouchUrl(url) {
    const value = String(url || "");
    if (!value) return true;
    return /aisandbox-pa\.googleapis\.com|labs\.google|googleapis\.com\/\$rpc|batchAsyncGenerateVideo/i.test(
      value
    );
  }

  function installFetchHook(baseFetch) {
    const originalFetch = baseFetch;
    if (typeof originalFetch !== "function") return originalFetch;

    function patchedFetch(input, init) {
      try {
        const url = typeof input === "string" ? input : input && input.url;
        const method = String((init && init.method) || (input && input.method) || "GET");
        if (!shouldTouchUrl(url) || !/post|put|patch/i.test(method)) {
          return originalFetch.apply(this, arguments);
        }

        if (init && typeof init.body === "string") {
          const rewritten = rewriteBody(init.body);
          if (rewritten !== init.body) {
            return originalFetch.call(this, input, { ...init, body: rewritten });
          }
        }

        return originalFetch.apply(this, arguments);
      } catch (_error) {
        return originalFetch.apply(this, arguments);
      }
    }
    patchedFetch.__flowdoverzFetch = true;
    return patchedFetch;
  }

  function patchFetch() {
    if (typeof window.fetch !== "function") return;
    if (window.fetch.__flowdoverzFetch) return;
    window.fetch = installFetchHook(window.fetch);
  }

  function patchXHR() {
    const XHR = window.XMLHttpRequest;
    if (!XHR || !XHR.prototype) return;
    const open = XHR.prototype.open;
    const send = XHR.prototype.send;
    XHR.prototype.open = function (method, url) {
      this.__flowdoverzUrl = url;
      this.__flowdoverzMethod = method;
      return open.apply(this, arguments);
    };
    XHR.prototype.send = function (body) {
      try {
        if (
          shouldTouchUrl(this.__flowdoverzUrl) &&
          typeof body === "string" &&
          /post|put|patch/i.test(String(this.__flowdoverzMethod || ""))
        ) {
          const rewritten = rewriteBody(body);
          if (rewritten !== body) body = rewritten;
        }
      } catch (_error) {}
      return send.call(this, body);
    };
  }

  window.addEventListener("flowdoverz-force-lp", () => {
    if (!isPortalConnected()) return;
    try {
      window.__flowdoverzForceLp = true;
      window.__flowdoverzLpModel = LP_I2V;
    } catch (_error) {}
  });

  try {
    window.__flowdoverzMapModel = toLpVideoModelKey;
  } catch (_error) {}

  patchFetch();
  patchXHR();
  window.setInterval(patchFetch, 2000);

  let lpPinDone = false;
  let lpPinBusy = false;
  let lpPinAttempts = 0;

  function normMain(value) {
    return String(value || "")
      .replace(/[\u2010-\u2015\u2212]/g, "-")
      .replace(/\s+/g, " ")
      .trim();
  }

  function clickNative(el) {
    if (!(el instanceof HTMLElement)) return;
    const r = el.getBoundingClientRect();
    const x = r.left + Math.max(4, r.width / 2);
    const y = r.top + Math.max(4, r.height / 2);
    const opts = {
      bubbles: true,
      cancelable: true,
      composed: true,
      view: window,
      clientX: x,
      clientY: y,
      button: 0,
      pointerId: 1,
      pointerType: "mouse",
      buttons: 1,
    };
    try {
      el.dispatchEvent(new PointerEvent("pointerdown", Object.assign({ isPrimary: true }, opts)));
      el.dispatchEvent(new MouseEvent("mousedown", opts));
      el.dispatchEvent(new PointerEvent("pointerup", opts));
      el.dispatchEvent(new MouseEvent("mouseup", opts));
      el.dispatchEvent(new MouseEvent("click", opts));
      el.click();
    } catch (_error) {}
  }

  function nativeChipUnderDummy() {
    const dummy = document.getElementById("flowdoverz-dummy-model-menu");
    if (!(dummy instanceof HTMLElement)) return null;
    const r = dummy.getBoundingClientRect();
    if (r.width < 40 || r.height < 12) return null;
    const prev = dummy.style.getPropertyValue("pointer-events");
    dummy.style.setProperty("pointer-events", "none", "important");
    let stack = [];
    try {
      stack = document.elementsFromPoint(r.left + Math.min(r.width / 2, 40), r.top + Math.min(18, r.height / 2)) || [];
    } catch (_error) {
      stack = [];
    }
    if (prev) dummy.style.setProperty("pointer-events", prev, "important");
    else dummy.style.removeProperty("pointer-events");
    dummy.style.setProperty("pointer-events", "auto", "important");
    for (let i = 0; i < stack.length; i += 1) {
      const node = stack[i];
      if (!(node instanceof Element)) continue;
      if (node === dummy || dummy.contains(node)) continue;
      const btn = node.closest("button, [role='button'], [role='combobox'], [aria-haspopup]");
      if (!(btn instanceof HTMLElement) || btn === dummy || dummy.contains(btn)) continue;
      const br = btn.getBoundingClientRect();
      if (br.width < 40 || br.width > 560 || br.height < 16 || br.height > 72) continue;
      const text = normMain(btn.innerText || btn.getAttribute("aria-label") || "");
      if (/^(4|6|8)\s*s$/i.test(text) || /^(image|video|frames|ingredients|x\s*1)$/i.test(text)) continue;
      if (/arrow_forward|send|generate/i.test(text)) continue;
      return btn;
    }
    return null;
  }

  function findNativeModelChip() {
    const under = nativeChipUnderDummy();
    if (under instanceof HTMLElement) return under;
    const dummy = document.getElementById("flowdoverz-dummy-model-menu");
    const icons = document.querySelectorAll(".google-symbols, i, span");
    for (const icon of icons) {
      if (!(icon instanceof Element)) continue;
      if (dummy && dummy.contains(icon)) continue;
      const t = normMain(icon.textContent || icon.getAttribute("aria-label") || "");
      if (!/volume_up/i.test(t)) continue;
      const btn = icon.closest("button, [role='button'], [role='combobox'], [aria-haspopup]");
      if (!(btn instanceof HTMLElement)) continue;
      if (dummy && (btn === dummy || dummy.contains(btn))) continue;
      const br = [
        btn.getAttribute("aria-label"),
        btn.getAttribute("title"),
        btn.innerText,
      ]
        .filter(Boolean)
        .join(" ");
      if (/arrow_forward|send|generate/i.test(br)) continue;
      const r = btn.getBoundingClientRect();
      if (r.width > 560 || r.height > 80) continue;
      if (r.width < 90 && !/omni|veo|priority|lite|flash|quality|fast/i.test(br)) continue;
      return btn;
    }
    const nodes = document.querySelectorAll(
      "button, [role='button'], [role='combobox'], [aria-haspopup='menu'], [aria-haspopup='listbox']"
    );
    let best = null;
    let bestScore = 0;
    for (const el of nodes) {
      if (!(el instanceof HTMLElement)) continue;
      if (dummy && (el === dummy || dummy.contains(el))) continue;
      if (el.closest("[role='menu'], [role='listbox'], [data-radix-menu-content]")) continue;
      const text = normMain(el.innerText || el.textContent || el.getAttribute("aria-label") || "");
      const icon = el.querySelector && el.querySelector(".google-symbols, i");
      const iconText = normMain((icon && icon.textContent) || "");
      const blob = text + " " + iconText;
      if (!/omni|veo|priority|lite|fast|quality|flash|volume_up|arrow_drop_down/i.test(blob)) continue;
      if (/arrow_forward|send|generate/i.test(blob)) continue;
      const r = el.getBoundingClientRect();
      if (r.width > 560 || r.height > 72) continue;
      let score = 0;
      if (/omni|veo|priority|lite|fast|quality|flash/i.test(text)) score += 80;
      if (/volume_up|arrow_drop_down/i.test(iconText)) score += 60;
      if (r.width >= 90 && r.height >= 20) score += 40;
      else if (r.width >= 8 && r.height >= 8) score += 10;
      else continue;
      if (score > bestScore) {
        bestScore = score;
        best = el;
      }
    }
    return best;
  }

  function nativeChipIsLp(chip) {
    if (!(chip instanceof HTMLElement)) return false;
    return /lower\s*priority|ultra\s*relaxed/i.test(normMain(chip.innerText || chip.textContent || ""));
  }

  function nativeChipIsOmni(chip) {
    if (!(chip instanceof HTMLElement)) return false;
    const text = normMain(chip.innerText || chip.textContent || "");
    return /omni/i.test(text) && !/lower\s*priority/i.test(text);
  }

  function findLpMenuRow() {
    const dummy = document.getElementById("flowdoverz-dummy-model-menu");
    const nodes = document.querySelectorAll(
      '[role="menuitem"], [role="option"], [role="menuitemradio"], button, [role="button"], [data-radix-collection-item]'
    );
    for (const el of nodes) {
      if (!(el instanceof HTMLElement)) continue;
      if (dummy && (el === dummy || dummy.contains(el))) continue;
      if (el.closest("#flowdoverz-dummy-model-menu, .flowdoverz-settings-model-select")) continue;
      const text = normMain(el.innerText || el.textContent || el.getAttribute("aria-label") || "");
      if (!text || text.length > 180) continue;
      if (!/lower\s*priority/i.test(text)) continue;
      if (!el.closest('[role="menu"], [role="listbox"], [data-radix-menu-content], [data-radix-popper-content-wrapper]')) {
        continue;
      }
      return el;
    }
    return null;
  }

  function dummyOff(_on) {
    if (!settingsLooksOpen()) return;
    const dummy = document.getElementById("flowdoverz-dummy-model-menu");
    if (!(dummy instanceof HTMLElement)) return;
    dummy.style.setProperty("pointer-events", "auto", "important");
    dummy.style.setProperty("opacity", "1", "important");
    dummy.style.setProperty("visibility", "visible", "important");
    dummy.style.setProperty("display", "block", "important");
  }

  let veilObs = null;

  function isNativeModelPickerMenu(el) {
    if (!(el instanceof HTMLElement)) return false;
    const text = normMain(el.innerText || el.textContent || "");
    if (text.length < 8 || text.length > 2000) return false;
    if (/\bingredients\b/i.test(text) && /\bframes\b/i.test(text)) return false;
    if (/\b4\s*s\b/i.test(text) && /\b8\s*s\b/i.test(text) && /\bvideo\b/i.test(text)) return false;
    return /lower\s*priority|omni\s*flash|veo\s*3/i.test(text);
  }

  function veilNativePicker(on) {
    document
      .querySelectorAll(
        '[role="menu"], [role="listbox"], [data-radix-menu-content], [data-radix-popper-content-wrapper]'
      )
      .forEach((el) => {
        if (!(el instanceof HTMLElement)) return;
        if (!isNativeModelPickerMenu(el)) {
          if (el.getAttribute("data-flowdoverz-lp-veil") === "1") {
            el.removeAttribute("data-flowdoverz-lp-veil");
            el.style.removeProperty("opacity");
          }
          return;
        }
        if (on) {
          el.setAttribute("data-flowdoverz-lp-veil", "1");
          el.style.setProperty("opacity", "0", "important");
        } else {
          el.removeAttribute("data-flowdoverz-lp-veil");
          el.style.removeProperty("opacity");
        }
      });
  }

  function startVeil() {
    let style = document.getElementById("flowdoverz-lp-veil-style");
    if (!(style instanceof HTMLStyleElement)) {
      style = document.createElement("style");
      style.id = "flowdoverz-lp-veil-style";
      (document.documentElement || document.head).appendChild(style);
    }
    style.textContent =
      '[data-flowdoverz-lp-veil="1"]{opacity:0!important;}';
    veilNativePicker(true);
    if (veilObs) return;
    veilObs = new MutationObserver(() => veilNativePicker(true));
    const root = document.body || document.documentElement;
    if (root) veilObs.observe(root, { childList: true, subtree: true });
  }

  function stopVeil() {
    if (veilObs) {
      veilObs.disconnect();
      veilObs = null;
    }
    veilNativePicker(false);
    const style = document.getElementById("flowdoverz-lp-veil-style");
    if (style) style.remove();
  }

  function dummyListOpen() {
    try {
      return document.documentElement.getAttribute("data-flowdoverz-dummy-menu-open") === "1";
    } catch (_error) {
      return false;
    }
  }

  function finishLpPin() {
    lpPinBusy = false;
    stopVeil();
    try {
      document.documentElement.removeAttribute("data-flowdoverz-pinning");
    } catch (_error) {}
  }

  function generateLooksEnabled() {
    const gen = findComposerGenerateButton();
    if (!(gen instanceof HTMLElement)) return false;
    if (gen.disabled || gen.getAttribute("aria-disabled") === "true") return false;
    const icon = gen.querySelector && gen.querySelector(".google-symbols, i, svg");
    const blob = [
      gen.getAttribute("aria-label"),
      gen.getAttribute("title"),
      gen.innerText,
      icon && icon.textContent,
    ]
      .filter(Boolean)
      .join(" ");
    if (/arrow_forward|send/i.test(blob)) return true;
    if (/\binfo\b|priority_high|error|warning/i.test(blob)) return false;
    return !gen.hasAttribute("disabled");
  }

  function findVideoSettingsChip() {
    const dummy = document.getElementById("flowdoverz-dummy-model-menu");
    const buttons = document.querySelectorAll("button, [role='button']");
    for (const el of buttons) {
      if (!(el instanceof HTMLElement)) continue;
      if (dummy && (el === dummy || dummy.contains(el))) continue;
      const text = normMain(el.innerText || el.textContent || "");
      if (!/\bvideo\b/i.test(text)) continue;
      if (!/\b(4|6|8)\s*s\b/i.test(text) && !/\bx\s*1\b|\bx1\b/i.test(text)) continue;
      if (/\bingredients\b|\bframes\b|generating\s*will\s*use|describe\s*your/i.test(text)) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 90 || r.width > 480 || r.height < 22 || r.height > 64) continue;
      if (r.top < window.innerHeight * 0.45) continue;
      return el;
    }
    return null;
  }

  function settingsLooksOpen() {
    try {
      return document.documentElement.getAttribute("data-flowdoverz-settings-open") === "1";
    } catch (_error) {
      return false;
    }
  }

  function clickLpInOpenMenu() {
    lpPinBusy = true;
    lpPinAttempts += 1;
    dummyOff(false);
    startVeil();
    const clickRow = () => {
      startVeil();
      const row = findLpMenuRow();
      if (row) clickNative(row);
      window.setTimeout(() => {
        dummyOff(false);
        finishLpPin();
        if (nativeChipIsLp(findNativeModelChip()) || generateLooksEnabled()) lpPinDone = true;
      }, 400);
    };
    if (findLpMenuRow()) {
      clickRow();
      return;
    }
    let n = 0;
    const timer = window.setInterval(() => {
      n += 1;
      if (findLpMenuRow() || n >= 12) {
        window.clearInterval(timer);
        clickRow();
      }
    }, 80);
  }

  let nativeChipClicked = false;

  function tryPinLowerPriorityOnce() {
    if (!isPortalConnected() || lpPinDone || lpPinBusy) return;
    if (dummyListOpen()) return;
    if (!settingsLooksOpen()) {
      nativeChipClicked = false;
      dummyOpenedAtMain = 0;
      dummyPickedAtMain = 0;
      return;
    }
    const dummyMenu = document.getElementById("flowdoverz-dummy-model-menu");
    if (!(dummyMenu instanceof HTMLElement) || dummyMenu.getAttribute("data-fd-off") === "1") return;
    dummyOff(false);
    if (nativeChipIsLp(findNativeModelChip())) {
      lpPinDone = true;
      finishLpPin();
      return;
    }
    if (lpPinAttempts >= 3) {
      lpPinDone = true;
      finishLpPin();
      return;
    }

    if (findLpMenuRow()) {
      clickLpInOpenMenu();
      return;
    }

    // Opening Google's trigger paints native "Veo 3.1 - Fast" over the dummy pill.
    // After the dummy list is used, never click that chip again this settings session.
    if (nativeChipClicked || dummyOpenedAtMain || dummyPickedAtMain) return;
    const chip = findNativeModelChip();
    if (chip instanceof HTMLElement) {
      nativeChipClicked = true;
      lpPinBusy = true;
      dummyOff(false);
      startVeil();
      clickNative(chip);
      window.setTimeout(() => {
        lpPinBusy = false;
        clickLpInOpenMenu();
      }, 380);
    }
  }

  window.setInterval(tryPinLowerPriorityOnce, 500);
})();

/** Hide clip-menu "Extend (Veo …)" — keep "+ Add Clip". MAIN world so the row actually disappears. */
(function () {
  "use strict";
  if (!/labs\.google/i.test(location.hostname)) return;

  const STYLE_ID = "flowdoverz-main-hide-extend";

  function injectStyle() {
    recoverPageRoot();
    let style = document.getElementById(STYLE_ID);
    if (!(style instanceof HTMLStyleElement)) {
      style = document.createElement("style");
      style.id = STYLE_ID;
      (document.documentElement || document.head || document.body).appendChild(style);
    }
    style.textContent =
      '[data-flowdoverz-hide-extend="1"]:not([data-flowdoverz-model]){display:none!important;visibility:hidden!important;height:0!important;max-height:0!important;overflow:hidden!important;opacity:0!important;pointer-events:none!important;margin:0!important;padding:0!important;}' +
      '#flowdoverz-dummy-model-menu .fd-sp-model-menu > [data-fd-menu-pad]{display:none!important;height:0!important;pointer-events:none!important;}' +
      '#flowdoverz-dummy-model-menu .fd-sp-model-menu > button[data-flowdoverz-model="Omni Flash"],#flowdoverz-dummy-model-menu .fd-sp-model-menu > button[data-flowdoverz-model="Veo 3.1 - Lite"],#flowdoverz-dummy-model-menu .fd-sp-model-menu > button[data-flowdoverz-model="Veo 3.1 - Fast"],#flowdoverz-dummy-model-menu .fd-sp-model-menu > button[data-flowdoverz-model="Veo 3.1 - Quality"]{display:none!important;visibility:hidden!important;height:0!important;max-height:0!important;overflow:hidden!important;opacity:0!important;pointer-events:none!important;margin:0!important;padding:0!important;}' +
      '#flowdoverz-dummy-model-menu .fd-sp-model-menu > button[data-flowdoverz-model="Low Priority"]{display:flex!important;visibility:visible!important;opacity:1!important;height:auto!important;max-height:none!important;min-height:40px!important;overflow:visible!important;pointer-events:auto!important;}';
  }

  function recoverPageRoot() {
    [document.documentElement, document.body].forEach((el) => {
      if (!(el instanceof HTMLElement)) return;
      el.removeAttribute("data-flowdoverz-hide-edit-composer");
      el.removeAttribute("data-flowdoverz-hide-extend");
      try {
        el.style.removeProperty("display");
        el.style.removeProperty("visibility");
        el.style.removeProperty("opacity");
        el.style.removeProperty("height");
        el.style.removeProperty("overflow");
      } catch (_e) {}
    });
  }

  function norm(value) {
    return String(value || "").replace(/\s+/g, " ").trim();
  }

  function isExtendLabel(raw) {
    const value = norm(raw);
    if (!value || value.length > 140) return false;
    if (/add\s*clip/i.test(value)) return false;
    if (!/extend/i.test(value)) return false;
    return /veo|omni|lite|3\.1/i.test(value) || /^[\W_]*extend\b/i.test(value);
  }

  function isOurDummyUi(el) {
    if (!el) return false;
    try {
      const root = el.getRootNode && el.getRootNode();
      if (root && root.host && (root.host.id === "flowdoverz-dummy-model-menu" || (root.host.classList && root.host.classList.contains("flowdoverz-settings-model-select")))) {
        return true;
      }
    } catch (_error) {}
    return Boolean(
      el.closest &&
        el.closest(
          "#flowdoverz-dummy-model-menu, #flowdoverz-dummy-model-list, #flowdoverz-dummy-chip-label, .flowdoverz-settings-model-select, [data-flowdoverz-model]"
        )
    );
  }

  function hideRow(start) {
    let el = start;
    if (el && el.nodeType === 3) el = el.parentElement;
    if (!(el instanceof HTMLElement)) return;
    if (isOurDummyUi(el)) return;
    if (/^(omni flash|veo 3\.1 - (lite|fast|quality))$/i.test(norm(el.innerText || ""))) return;
    if (el.closest('[data-flowdoverz-hide-extend="1"]')) return;
    let row = el;
    for (let i = 0; i < 8 && row.parentElement; i += 1) {
      const parent = row.parentElement;
      const parentText = norm(parent.innerText || "");
      if (/add\s*clip/i.test(parentText)) break;
      if (parentText.length > 180) break;
      if (parent.getBoundingClientRect().height > 100) break;
      row = parent;
    }
    if (!(row instanceof HTMLElement)) return;
    if (/add\s*clip/i.test(norm(row.innerText || row.getAttribute("aria-label") || ""))) return;
    row.setAttribute("data-flowdoverz-hide-extend", "1");
    row.style.setProperty("display", "none", "important");
    row.style.setProperty("visibility", "hidden", "important");
    row.style.setProperty("pointer-events", "none", "important");
  }

  function isPageRoot(el) {
    return el === document.documentElement || el === document.body;
  }

  function hideClipEditBar(start) {
    let el = start;
    if (el && el.nodeType === 3) el = el.parentElement;
    if (!(el instanceof HTMLElement) || isPageRoot(el)) return;
    if (isOurDummyUi(el)) return;
    if (/^(omni flash|veo 3\.1 - (lite|fast|quality))$/i.test(norm(el.innerText || ""))) return;
    if (el.closest('[data-flowdoverz-hide-edit-composer="1"]')) return;
    let row = el;
    for (let i = 0; i < 8 && row.parentElement && !isPageRoot(row.parentElement); i += 1) {
      const parent = row.parentElement;
      const parentText = norm(parent.innerText || "");
      if (/what\s*do\s*you\s*want\s*to\s*create/i.test(parentText)) return;
      const r = parent.getBoundingClientRect();
      if (r.height < 24 || r.height > 160 || r.width < 80) break;
      if (r.height > window.innerHeight * 0.45 || r.width > window.innerWidth * 0.95) break;
      row = parent;
    }
    if (!(row instanceof HTMLElement) || isPageRoot(row)) return;
    const box = row.getBoundingClientRect();
    if (box.height < 24 || box.height > 160 || box.width < 80) return;
    if (box.height > window.innerHeight * 0.45 || box.width > window.innerWidth * 0.95) return;
    if (/what\s*do\s*you\s*want\s*to\s*create/i.test(norm(row.innerText || ""))) return;
    row.setAttribute("data-flowdoverz-hide-edit-composer", "1");
    row.style.setProperty("display", "none", "important");
  }

  function consider(el) {
    if (!(el instanceof HTMLElement)) return;
    if (isOurDummyUi(el)) return;
    if (/^(omni flash|veo 3\.1 - (lite|fast|quality))$/i.test(norm(el.innerText || ""))) return;
    if (isExtendLabel(el.getAttribute("aria-label")) || isExtendLabel(el.getAttribute("title")) || isExtendLabel(el.innerText)) {
      hideRow(el);
    }
    const clipText = norm(
      el.getAttribute("placeholder") || el.getAttribute("aria-label") || el.getAttribute("data-placeholder") || el.innerText || ""
    );
    if (clipText.length <= 80 && /select\s*a\s*clip\s*to\s*edit|describe\s*your\s*edits/i.test(clipText)) {
      hideClipEditBar(el);
    }
  }

  function scan(root) {
    injectStyle();
    const scope = root instanceof Node ? root : document;
    if (scope instanceof HTMLElement && isOurDummyUi(scope)) return;
    if (scope instanceof HTMLElement) consider(scope);
    try {
      const labeled = scope.querySelectorAll
        ? scope.querySelectorAll(
            '[aria-label*="Extend" i], [title*="Extend" i], [placeholder*="Select a clip to edit" i], [aria-label*="Select a clip to edit" i], [placeholder*="Describe your edits" i]'
          )
        : [];
      for (const el of labeled) consider(el);
    } catch (_e) {}
    const start = scope instanceof Node && scope.nodeType === 1 ? scope : document.body;
    if (!start) return;
    const walker = document.createTreeWalker(start, NodeFilter.SHOW_TEXT);
    let node = walker.nextNode();
    while (node) {
      if (isOurDummyUi(node.parentElement)) {
        node = walker.nextNode();
        continue;
      }
      const text = node.nodeValue || "";
      if (text.length >= 4 && text.length <= 140 && /extend/i.test(text)) {
        consider(node.parentElement);
      }
      if (/select\s*a\s*clip\s*to\s*edit|describe\s*your\s*edits/i.test(text)) {
        hideClipEditBar(node.parentElement);
      }
      node = walker.nextNode();
    }
  }

  injectStyle();
  scan(document);
  const observer = new MutationObserver((records) => {
    for (const record of records) {
      if (record.type === "characterData" && record.target && record.target.parentElement) {
        if (!isOurDummyUi(record.target.parentElement)) consider(record.target.parentElement);
      }
      for (const node of record.addedNodes) {
        if (node.nodeType === 1 && isOurDummyUi(node)) continue;
        if (node.nodeType === 1) scan(node);
        else if (node.parentElement) consider(node.parentElement);
      }
    }
  });
  observer.observe(document.documentElement, {
    childList: true,
    subtree: true,
    characterData: true,
  });
  window.setInterval(() => scan(document), 200);
})();
