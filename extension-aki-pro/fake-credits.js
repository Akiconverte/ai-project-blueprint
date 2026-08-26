/**
 * Jin-style Flow UI paint (light).
 * Only active when extension status === "connected" (website linked).
 * - Fake credits start at 45000; deduct per selected model; reset each day
 * - Dummy model row in Video settings (between aspect divider and 4s/6s/8s)
 * - Network always Lower Priority via fake-models-main.js (MAIN world)
 */
(function () {
  "use strict";

  if (!/labs\.google/i.test(location.hostname)) return;
  if (!/fx\/tools\/flow/i.test(location.href + location.pathname)) return;

  const STYLE_ID = "flowdoverz-jin-flow-style";
  const EARLY_CREDIT_STYLE_ID = "flowdoverz-early-credit-hide";

  function removeEarlyCreditHide() {
    const el = document.getElementById(EARLY_CREDIT_STYLE_ID);
    if (el) el.remove();
  }

  // Jin Tools exact storage key (+ legacy migrate).
  const STORAGE_KEY = "fakeBalance";
  const STORAGE_KEY_LEGACY = "flowdoverz_fake_balance";
  const BALANCE_DAY_KEY = "flowdoverz_fake_balance_day";
  const MODEL_KEY = "flowdoverz_fake_model";
  const EMAIL_ROTATION_KEY = "flowdoverz_profile_email_n";
  const SESSION_EMAIL_KEY = "flowdoverz_profile_session_n";
  const DEFAULT_BALANCE = 45000; // Jin: 0xafc8
  const DEDUCT_COOLDOWN_MS = 2500;
  const DISPLAY_NAME = "Aki Flow";
  const LOGO_URL = chrome.runtime.getURL("logo.png");
  // Preload so the identity cover never flashes empty.
  try {
    const preload = new Image();
    preload.src = LOGO_URL;
  } catch (_error) {}
  const DEFAULT_MODEL = "Low Priority";
  const PAINT_MIN_MS = 40;
  const JIN_PAINT_INTERVAL_MS = 50; // Jin setInterval(..., 0x32)

  // Jin exact credit map
  const CREDIT_MAP = {
    "Low Priority": 0,
    "Veo 3.1 - Low Priority": 0,
  };
  const FAKE_MODELS = ["Low Priority"];

  let fakeBalance = DEFAULT_BALANCE;
  let balanceDay = "";
  let selectedModel = DEFAULT_MODEL;
  let fakeModelName = DEFAULT_MODEL; // Jin alias
  let lastDeductAt = 0;
  let lastDeductTime = 0; // Jin alias
  let ready = false;
  let emailIndex = 1;
  let fakeEmail = "akiflow@gmail.com";
  let pinLpBusy = false;
  let stylesReady = false;
  let paintScheduled = false;
  let lastPaintAt = 0;
  let preferredDuration = 8;
  let preferredAspect = "16:9";
  let durationDefaultForModel = "";
  let lastDurationForceAt = 0;
  let dummyModelWrap = null;
  let dummyMenuHeld = false;
  let dummyOpenedAt = 0;
  let dummyClosedAt = 0;
  let lastDummySlot = null;
  let settingsPanelOpen = false;
  let settingsAnchorRect = null;
  let settingsLoadTimer = 0;
  let settingsLoadArmedAt = 0;
  let settingsLoadUntil = 0;
  let portalConnected = false;
  let loopStarted = false;
  let paintTimerId = 0;
  let paintObserver = null;
  let identityArmTimer = 0;
  let identityArmUntil = 0;
  // Jin deduction state machine
  let pendingDeductCost = 0;
  let isWaitingForPercentage = false;
  let isLockedBySubmission = false;
  let waitStartTime = 0;
  let isGenerating = false;
  let isImageModeActive = false;
  let setupState = 0;
  let lastActionTime = 0;
  let setupStartTime = 0;

  function formatBalance(value) {
    return String(Math.max(0, Math.floor(Number(value) || 0)));
  }

  function normalize(value) {
    return String(value || "")
      .replace(/[\u2010-\u2015\u2212]/g, "-")
      .replace(/\s+/g, " ")
      .trim();
  }

  const DUMMY_HANDLER_V = "27";

  function isDummyModelUi(el) {
    if (!el) return false;
    try {
      const root = el.getRootNode && el.getRootNode();
      if (root && root.host && (root.host.id === "flowdoverz-dummy-model-menu" || root.host.classList.contains("flowdoverz-settings-model-select"))) {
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

  function dummyRoot(wrap) {
    if (!(wrap instanceof HTMLElement)) return null;
    return wrap.shadowRoot || wrap;
  }

  function dummyQuery(wrap, selector) {
    const root = dummyRoot(wrap);
    return root ? root.querySelector(selector) : null;
  }

  function dummyQueryAll(wrap, selector) {
    const root = dummyRoot(wrap);
    return root ? Array.from(root.querySelectorAll(selector)) : [];
  }

  function parkDummyMenu(wrap) {
    const root = dummyRoot(wrap);
    document.querySelectorAll("#flowdoverz-dummy-model-list").forEach((floating) => {
      if (!(floating instanceof HTMLElement)) return;
      floating.removeAttribute("id");
      floating.style.setProperty("position", "relative", "important");
      floating.style.setProperty("top", "auto", "important");
      floating.style.setProperty("left", "auto", "important");
      if (root && floating.parentNode !== root) root.appendChild(floating);
      else if (!root) floating.remove();
    });
  }

  function sizeDummyIcons(scope) {
    if (!scope || !scope.querySelectorAll) return;
    scope.querySelectorAll("svg, .fd-ms-icon").forEach((el) => {
      if (!(el instanceof HTMLElement) && !(el instanceof SVGElement)) return;
      if (el.setAttribute) {
        el.setAttribute("width", "18");
        el.setAttribute("height", "18");
      }
      el.style.setProperty("width", "18px", "important");
      el.style.setProperty("height", "18px", "important");
      el.style.setProperty("min-width", "18px", "important");
      el.style.setProperty("max-width", "18px", "important");
      el.style.setProperty("flex", "0 0 18px", "important");
    });
  }

  function dockDummyMenu(wrap, open) {
    if (!(wrap instanceof HTMLElement)) return;
    parkDummyMenu(wrap);
    const root = dummyRoot(wrap);
    const menu = root ? root.querySelector(".fd-sp-model-menu") : null;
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
    menu.style.setProperty("z-index", "2", "important");
    menu.style.setProperty("overflow", "visible", "important");
    sizeDummyIcons(menu);
  }

  function isDummyMenuOpen() {
    try {
      if (document.documentElement.getAttribute("data-flowdoverz-dummy-menu-open") === "1") return true;
    } catch (_error) {}
    if (dummyMenuHeld && Date.now() - dummyOpenedAt < 20000) return true;
    const wrap = dummyModelWrap;
    return Boolean(wrap instanceof HTMLElement && wrap.getAttribute("data-open") === "1");
  }

  function onDummyToggleFromMain(event) {
    const wrap =
      dummyModelWrap ||
      document.getElementById("flowdoverz-dummy-model-menu") ||
      (event.target instanceof Element
        ? event.target.closest("#flowdoverz-dummy-model-menu, .flowdoverz-settings-model-select")
        : null);
    if (!(wrap instanceof HTMLElement)) return;
    dummyModelWrap = wrap;
    const open = Boolean(event.detail && event.detail.open);
    dummyMenuHeld = open;
    if (open) dummyOpenedAt = Date.now();
    else dummyClosedAt = Date.now();
    setDummyMenuOpen(wrap, open);
  }

  function onDummyPickFromMain(event) {
    const fromDetail = event.detail && event.detail.name;
    const fromAttr = document.documentElement.getAttribute("data-flowdoverz-dummy-model");
    const name = fromDetail || fromAttr;
    const wrap = dummyModelWrap || document.getElementById("flowdoverz-dummy-model-menu");
    if (!name || !(wrap instanceof HTMLElement)) return;
    applySettingsModelChoice(wrap, name);
  }

  function emailFromIndex(n) {
    return `akiflow@gmail.com`;
  }

  function slotToEmailIndex(slot) {
    const match = String(slot || "")
      .trim()
      .toUpperCase()
      .match(/^C([1-4])$/);
    return match ? Number(match[1]) : 0;
  }

  function publishSelectedModel() {
    try {
      document.documentElement.setAttribute("data-flowdoverz-selected-model", selectedModel || "");
    } catch (_error) {}
    try {
      window.localStorage.setItem("flowdoverz_selected_model", selectedModel || "");
    } catch (_error) {}
    publishDuration();
  }

  function todayKey() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  /** Reset to 45000 once per calendar day. */
  function ensureDailyBalance() {
    const today = todayKey();
    if (balanceDay === today) return false;
    balanceDay = today;
    fakeBalance = DEFAULT_BALANCE;
    persist();
    return true;
  }

  function persist() {
    try {
      chrome.storage.local.set({
        [STORAGE_KEY]: fakeBalance,
        [STORAGE_KEY_LEGACY]: fakeBalance,
        [BALANCE_DAY_KEY]: balanceDay || todayKey(),
        [MODEL_KEY]: selectedModel,
      });
    } catch (_error) {}
  }

  function loadState() {
    return new Promise((resolve) => {
      try {
        chrome.storage.local.get(
          [STORAGE_KEY, STORAGE_KEY_LEGACY, BALANCE_DAY_KEY, MODEL_KEY],
          (data) => {
            const today = todayKey();
            const storedDay = String((data && data[BALANCE_DAY_KEY]) || "");
            if (storedDay !== today) {
              balanceDay = today;
              fakeBalance = DEFAULT_BALANCE;
            } else {
              balanceDay = today;
              const jinVal = Number(data && data[STORAGE_KEY]);
              const legacyVal = Number(data && data[STORAGE_KEY_LEGACY]);
              const value = Number.isFinite(jinVal) && jinVal >= 0 ? jinVal : legacyVal;
              fakeBalance =
                Number.isFinite(value) && value >= 0 ? value : DEFAULT_BALANCE;
            }
            const model = String((data && data[MODEL_KEY]) || "").trim();
            if (model && CREDIT_MAP[model] != null) {
              selectedModel = model;
              fakeModelName = model;
            }
            ready = true;
            persist();
            publishSelectedModel();
            resolve();
          }
        );
      } catch (_error) {
        balanceDay = todayKey();
        fakeBalance = DEFAULT_BALANCE;
        ready = true;
        publishSelectedModel();
        resolve();
      }
    });
  }

  function resolveEmailIndex() {
    return new Promise((resolve) => {
      try {
        chrome.storage.local.get(["activeSlot", EMAIL_ROTATION_KEY], (localData) => {
          const fromSlot = slotToEmailIndex(localData && localData.activeSlot);
          if (fromSlot) {
            emailIndex = fromSlot;
            fakeEmail = emailFromIndex(emailIndex);
            resolve(emailIndex);
            return;
          }
          const prev = Number(localData && localData[EMAIL_ROTATION_KEY]) || 0;
          emailIndex = (prev % 4) + 1;
          fakeEmail = emailFromIndex(emailIndex);
          try {
            chrome.storage.local.set({ [EMAIL_ROTATION_KEY]: emailIndex });
          } catch (_error) {}
          try {
            if (chrome.storage.session) {
              chrome.storage.session.set({ [SESSION_EMAIL_KEY]: emailIndex });
            }
          } catch (_error) {}
          resolve(emailIndex);
        });
      } catch (_error) {
        emailIndex = 1;
        fakeEmail = emailFromIndex(1);
        resolve(1);
      }
    });
  }

  function injectStyles() {
    let style = document.getElementById(STYLE_ID);
    if (!style) {
      style = document.createElement("style");
      style.id = STYLE_ID;
      (document.documentElement || document.head || document.body).appendChild(style);
    }
    // Always refresh CSS so design fixes apply after extension reload.
    style.textContent = `
      /* Jin Tools exact: relabel native Flow model chip. Do not font-size:0 children. */
      button[data-fake-model],
      [role='button'][data-fake-model]{
        color:transparent!important;
        position:relative!important;
      }
      .flowdoverz-settings-model-select [data-flowdoverz-model]{
        display:flex!important;
        visibility:visible!important;
        height:auto!important;
        max-height:none!important;
        opacity:1!important;
        pointer-events:auto!important;
      }
      textarea, [contenteditable='true'], [contenteditable='plaintext-only']{
        pointer-events:auto!important;
        user-select:text!important;
        -webkit-user-select:text!important;
        opacity:1!important;
        visibility:visible!important;
      }
      button[data-fake-model]::after,
      [role='button'][data-fake-model]::after{
        content:attr(data-fake-model)!important;
        position:absolute!important;
        left:34px!important;
        top:50%!important;
        transform:translateY(-50%)!important;
        color:#fff!important;
        font-family:'Google Sans Text',sans-serif!important;
        font-size:12px!important;
        pointer-events:none!important;
        white-space:nowrap!important;
      }
      /* Settings chips without the speaker icon */
      button[data-fake-model][data-fake-model-inline='1']::after,
      [role='button'][data-fake-model][data-fake-model-inline='1']::after{
        left:14px!important;
        font-size:14px!important;
      }
      button[data-fake-model] i,
      button[data-fake-model] .google-symbols,
      [role='button'][data-fake-model] i,
      [role='button'][data-fake-model] .google-symbols{
        color:#fff!important;
        visibility:visible!important;
      }
      /* Do not hide native Lower Priority / model rows — that disables Generate. */
      div[role='menuitem'][data-fake-active='true'],
      [role='menuitem'][data-fake-active='true']{
        background-color:rgba(255,255,255,.1)!important;
        border-radius:12px!important;
      }
      a[data-fake-credits]{
        color:transparent!important;
        position:relative!important;
      }
      a[data-fake-credits]::after{
        content:attr(data-fake-credits) " credits"!important;
        position:absolute!important;
        left:0.25rem!important;
        top:0!important;
        color:#DADCE0!important;
        text-decoration:underline!important;
        white-space:nowrap!important;
      }
      button[data-hide-tab='true'],
      [data-hide-tab='true']{
        display:none!important;
      }
      button[data-hide-submit='true']{
        display:none!important;
        pointer-events:none!important;
        opacity:0!important;
      }
      button[data-hide-signout='true']{
        display:none!important;
      }
      button[data-hide-agent='true']{
        display:none!important;
      }
      html[data-flowdoverz-portal-connected="1"] header a[href*="flow_ai_credits_page"]:not([data-fake-total-credits]),
      html[data-flowdoverz-portal-connected="1"] [role="banner"] a[href*="flow_ai_credits_page"]:not([data-fake-total-credits]),
      html[data-flowdoverz-portal-connected="1"] nav a[href*="flow_ai_credits_page"]:not([data-fake-total-credits]){
        font-size:0!important;
        color:transparent!important;
        -webkit-text-fill-color:transparent!important;
      }
      a[href*='flow_ai_credits_page'][data-fake-total-credits]{
        font-size:0!important;
        color:transparent!important;
      }
      a[href*='flow_ai_credits_page'][data-fake-total-credits]::after{
        content:attr(data-fake-total-credits) " Google Flow credits"!important;
        font-size:16px!important;
        color:#fff!important;
        visibility:visible!important;
        text-decoration:underline!important;
        white-space:nowrap!important;
      }
      #ct-blur-overlay{
        position:fixed!important;
        top:0!important;
        left:0!important;
        width:100vw!important;
        height:100vh!important;
        backdrop-filter:blur(10px)!important;
        background:rgba(0,0,0,0.6)!important;
        z-index:2147483646!important;
        pointer-events:auto!important;
      }
      [data-flowdoverz-stray-model-menu='1']{
        opacity:0!important;
      }
      button[data-elevate-btn='true']{
        z-index:2147483647!important;
        box-shadow:0 0 0 2px rgba(255,255,255,0.1),0 0 30px rgba(255,255,255,0.3)!important;
      }
      /* Credits balance is painted via textContent (native layout) — no ::after overlays. */
      [data-flowdoverz-profile-avatar='1']{
        background-size:cover!important;
        background-position:center!important;
        background-repeat:no-repeat!important;
        color:transparent!important;
        font-size:0!important;
        -webkit-text-fill-color:transparent!important;
      }
      [data-flowdoverz-profile-avatar='1'] > *{
        opacity:0!important;
      }
      [data-flowdoverz-gen-cost]{
        font-size:0!important;
        color:transparent!important;
      }
      [data-flowdoverz-gen-cost]::after{
        content:"Generating will use " attr(data-flowdoverz-gen-cost) " credits"!important;
        font-size:12px!important;
        color:#dadce0!important;
        visibility:visible!important;
        white-space:nowrap!important;
      }
      [data-flowdoverz-hide-10s='true'],
      [data-flowdoverz-hide-batch='true'],
      [data-flowdoverz-hide-duration='true'],
      [data-flowdoverz-hide-zero-credits='1'],
      [data-flowdoverz-hide-4k='1'],
      [data-flowdoverz-hide-720p='1']{
        display:none!important;
        height:0!important;
        max-height:0!important;
        overflow:hidden!important;
        visibility:hidden!important;
        pointer-events:none!important;
        margin:0!important;
        padding:0!important;
      }
      /* Omni Flash duration — same design as Veo Lite native track */
      #flowdoverz-duration-bar{
        display:flex!important;
        align-items:stretch!important;
        flex-direction:row!important;
        width:100%!important;
        max-width:100%!important;
        margin:8px 0 0!important;
        padding:3px!important;
        box-sizing:border-box!important;
        background:#292a2d!important;
        border-radius:999px!important;
        gap:0!important;
        min-height:40px!important;
        height:40px!important;
        overflow:hidden!important;
        border:0!important;
        box-shadow:none!important;
      }
      #flowdoverz-duration-bar button[data-flowdoverz-duration]{
        flex:1 1 0!important;
        display:inline-flex!important;
        align-items:center!important;
        justify-content:center!important;
        height:100%!important;
        min-height:0!important;
        margin:0!important;
        padding:0 8px!important;
        border:0!important;
        border-radius:999px!important;
        background:transparent!important;
        color:#e8eaed!important;
        font-family:'Google Sans Text','Google Sans',Roboto,sans-serif!important;
        font-size:14px!important;
        font-weight:500!important;
        letter-spacing:0!important;
        line-height:1!important;
        cursor:pointer!important;
        box-shadow:none!important;
        outline:none!important;
      }
      #flowdoverz-duration-bar button[data-flowdoverz-duration][data-active='true']{
        background:#3c4043!important;
        color:#fff!important;
      }
      #flowdoverz-settings-loading{
        position:fixed!important;
        z-index:2147483002!important;
        display:flex!important;
        align-items:center!important;
        justify-content:center!important;
        background:rgba(19,19,20,.92)!important;
        border-radius:28px!important;
        pointer-events:none!important;
        box-sizing:border-box!important;
      }
      #flowdoverz-settings-loading .fd-sp-spin{
        width:22px!important;
        height:22px!important;
        border:2px solid #3c4043!important;
        border-top-color:#e8eaed!important;
        border-radius:50%!important;
        animation:flowdoverz-spin .7s linear infinite!important;
      }
      @keyframes flowdoverz-spin{
        to{transform:rotate(360deg)}
      }
      /* Fake settings panel (replaces native Video settings chip popover) */
      #flowdoverz-settings-backdrop{
        position:fixed!important;
        inset:0!important;
        z-index:2147483000!important;
        background:transparent!important;
      }
      #flowdoverz-settings-panel{
        position:fixed!important;
        z-index:2147483001!important;
        width:min(320px, calc(100vw - 24px))!important;
        max-height:min(92vh, 640px)!important;
        overflow:visible!important;
        padding:12px!important;
        box-sizing:border-box!important;
        background:#131314!important;
        border:1px solid #2a2a2d!important;
        border-radius:28px!important;
        box-shadow:0 16px 48px rgba(0,0,0,.55)!important;
        font-family:'Google Sans Text','Google Sans',Roboto,sans-serif!important;
        color:#e8eaed!important;
      }
      #flowdoverz-settings-panel .fd-sp-grid{
        display:grid!important;
        grid-template-columns:1fr 1fr!important;
        gap:8px!important;
        margin:0 0 10px!important;
      }
      #flowdoverz-settings-panel .fd-sp-mode{
        display:flex!important;
        align-items:center!important;
        justify-content:center!important;
        gap:8px!important;
        min-height:44px!important;
        margin:0!important;
        padding:8px 10px!important;
        border:0!important;
        border-radius:999px!important;
        background:#1e1f20!important;
        color:#e8eaed!important;
        font:inherit!important;
        font-size:14px!important;
        font-weight:500!important;
        cursor:default!important;
        box-shadow:none!important;
      }
      #flowdoverz-settings-panel .fd-sp-mode[data-active='true']{
        background:#fff!important;
        color:#131314!important;
      }
      #flowdoverz-settings-panel .fd-sp-mode svg{
        width:18px!important;
        height:18px!important;
        flex:0 0 auto!important;
      }
      /* Jin-style model select inside native settings (between aspect and duration) */
      /* Standalone model pill — separate from duration track (2nd-image layout) */
      .flowdoverz-settings-model-select{
        position:relative!important;
        display:block!important;
        width:100%!important;
        margin:0 0 8px!important;
        padding:0!important;
        border:0!important;
        background:transparent!important;
        box-sizing:border-box!important;
        z-index:5!important;
        font-family:'Google Sans Text','Google Sans',Roboto,sans-serif!important;
        pointer-events:auto!important;
        visibility:visible!important;
        opacity:1!important;
        flex:0 0 auto!important;
        align-self:stretch!important;
      }
      .flowdoverz-settings-model-select .fd-sp-model-btn{
        display:flex!important;
        align-items:center!important;
        justify-content:space-between!important;
        gap:8px!important;
        width:100%!important;
        min-height:36px!important;
        height:36px!important;
        margin:0!important;
        padding:0 16px!important;
        box-sizing:border-box!important;
        border:0!important;
        border-radius:999px!important;
        background:#1f1f1f!important;
        color:#fff!important;
        font-family:'Google Sans Text','Google Sans',Roboto,sans-serif!important;
        font-size:14px!important;
        font-weight:500!important;
        line-height:1!important;
        letter-spacing:0!important;
        cursor:pointer!important;
        text-align:left!important;
        box-shadow:none!important;
        outline:none!important;
      }
      /* Closed trigger = text + caret only (exact 2nd-image style) */
      .flowdoverz-settings-model-select .fd-sp-model-btn > .fd-ms-icon{
        display:none!important;
      }
      .flowdoverz-settings-model-select .fd-sp-model-label{
        flex:1 1 auto!important;
        min-width:0!important;
        overflow:hidden!important;
        text-overflow:ellipsis!important;
        white-space:nowrap!important;
        color:#fff!important;
      }
      .flowdoverz-settings-model-select .fd-ms-chevron,
      .flowdoverz-settings-model-select .fd-ms-caret{
        margin-left:auto!important;
        width:16px!important;
        height:16px!important;
        flex:0 0 auto!important;
        color:#fff!important;
        opacity:1!important;
      }
      .flowdoverz-settings-model-select .fd-sp-model-menu > [data-fd-menu-pad]{
        display:none!important;
        height:0!important;
        min-height:0!important;
        max-height:0!important;
        padding:0!important;
        margin:0!important;
        overflow:hidden!important;
        pointer-events:none!important;
        border:0!important;
      }
      .flowdoverz-settings-model-select .fd-sp-model-menu{
        display:none!important;
        position:absolute!important;
        left:0!important;
        right:0!important;
        top:calc(100% + 6px)!important;
        z-index:2147483646!important;
        margin:0!important;
        padding:8px!important;
        box-sizing:border-box!important;
        background:#1f1f1f!important;
        background-color:#1f1f1f!important;
        border-radius:16px!important;
        box-shadow:0 8px 28px rgba(0,0,0,.45)!important;
        pointer-events:auto!important;
      }
      .flowdoverz-settings-model-select[data-open='1']{
        height:auto!important;
        min-height:36px!important;
        overflow:visible!important;
      }
      .flowdoverz-settings-model-select[data-open='1'] .fd-sp-model-menu{
        display:flex!important;
        flex-direction:column!important;
        position:absolute!important;
        top:calc(100% + 6px)!important;
        left:0!important;
        right:0!important;
        width:100%!important;
        min-height:200px!important;
        padding:8px!important;
        box-sizing:border-box!important;
        background:#1f1f1f!important;
        background-color:#1f1f1f!important;
        border-radius:16px!important;
        isolation:isolate!important;
        transform:translateZ(0)!important;
        z-index:2147483646!important;
        pointer-events:auto!important;
        overflow:hidden!important;
      }
      .flowdoverz-settings-model-select .fd-sp-model-menu button{
        display:flex!important;
        align-items:center!important;
        gap:12px!important;
        width:100%!important;
        margin:0!important;
        padding:10px 12px!important;
        border:0!important;
        border-radius:12px!important;
        background:transparent!important;
        color:#fff!important;
        -webkit-text-fill-color:#fff!important;
        font:inherit!important;
        font-size:14px!important;
        font-weight:500!important;
        cursor:pointer!important;
        text-align:left!important;
        pointer-events:auto!important;
        visibility:visible!important;
        opacity:1!important;
        height:auto!important;
        max-height:none!important;
      }
      .flowdoverz-settings-model-select .fd-sp-model-menu button[data-flowdoverz-model="Low Priority"]{
        display:flex!important;
        visibility:visible!important;
        opacity:1!important;
        height:auto!important;
        max-height:none!important;
        min-height:40px!important;
        pointer-events:auto!important;
      }
      .flowdoverz-settings-model-select .fd-sp-model-menu button:not([data-flowdoverz-model="Low Priority"]){
        display:none!important;
        visibility:hidden!important;
        height:0!important;
        max-height:0!important;
        overflow:hidden!important;
        pointer-events:none!important;
        margin:0!important;
        padding:0!important;
      }
      .flowdoverz-settings-model-select .fd-sp-model-menu button:hover{
        background:#2a2b2e!important;
      }
      .flowdoverz-settings-model-select .fd-sp-model-menu button[data-active='true']{
        background:#3c4043!important;
      }
      .flowdoverz-settings-model-select .fd-ms-icon,
      .flowdoverz-settings-model-select .fd-ms-chevron{
        width:18px!important;
        height:18px!important;
        flex:0 0 auto!important;
      }
      #flowdoverz-settings-panel .fd-sp-model-wrap{
        position:relative!important;
        margin:0 0 10px!important;
      }
      #flowdoverz-settings-panel .fd-sp-model-btn{
        display:flex!important;
        align-items:center!important;
        justify-content:space-between!important;
        gap:10px!important;
        width:100%!important;
        min-height:44px!important;
        margin:0!important;
        padding:10px 14px!important;
        box-sizing:border-box!important;
        border:0!important;
        border-radius:999px!important;
        background:#1e1f20!important;
        color:#fff!important;
        font:inherit!important;
        font-size:14px!important;
        font-weight:500!important;
        cursor:pointer!important;
        text-align:left!important;
        box-shadow:none!important;
      }
      #flowdoverz-settings-panel .fd-sp-model-btn .fd-ms-chevron,
      #flowdoverz-settings-panel .fd-sp-model-btn .fd-ms-caret{
        width:18px!important;
        height:18px!important;
        opacity:.9!important;
        flex:0 0 auto!important;
      }
      #flowdoverz-settings-panel .fd-sp-model-menu{
        display:none!important;
        position:absolute!important;
        left:0!important;
        right:0!important;
        top:calc(100% + 6px)!important;
        z-index:5!important;
        margin:0!important;
        padding:8px!important;
        box-sizing:border-box!important;
        background:#1f1f1f!important;
        border-radius:16px!important;
        box-shadow:0 8px 28px rgba(0,0,0,.45)!important;
      }
      #flowdoverz-settings-panel .fd-sp-model-wrap[data-open='1'] .fd-sp-model-menu{
        display:block!important;
      }
      #flowdoverz-settings-panel .fd-sp-model-menu button{
        display:flex!important;
        align-items:center!important;
        gap:12px!important;
        width:100%!important;
        margin:0!important;
        padding:10px 12px!important;
        border:0!important;
        border-radius:12px!important;
        background:transparent!important;
        color:#fff!important;
        font:inherit!important;
        font-size:14px!important;
        font-weight:500!important;
        cursor:pointer!important;
        text-align:left!important;
      }
      #flowdoverz-settings-panel .fd-sp-model-menu button:hover{
        background:#2a2b2e!important;
      }
      #flowdoverz-settings-panel .fd-sp-model-menu button[data-active='true']{
        background:#3c4043!important;
      }
      #flowdoverz-settings-panel .fd-ms-icon{
        width:18px!important;
        height:18px!important;
        flex:0 0 auto!important;
      }
      #flowdoverz-settings-panel .fd-sp-aspect{
        display:grid!important;
        grid-template-columns:1fr 1fr!important;
        gap:8px!important;
        margin:0 0 12px!important;
      }
      #flowdoverz-settings-panel .fd-sp-aspect button{
        display:flex!important;
        flex-direction:column!important;
        align-items:center!important;
        justify-content:center!important;
        gap:6px!important;
        min-height:64px!important;
        margin:0!important;
        padding:10px!important;
        border:0!important;
        border-radius:18px!important;
        background:#1e1f20!important;
        color:#e8eaed!important;
        font:inherit!important;
        font-size:13px!important;
        font-weight:500!important;
        cursor:pointer!important;
      }
      #flowdoverz-settings-panel .fd-sp-aspect button[data-active='true']{
        background:#3c4043!important;
        color:#fff!important;
      }
      #flowdoverz-settings-panel .fd-sp-aspect .fd-sp-ratio{
        border:2px solid currentColor!important;
        border-radius:3px!important;
        opacity:.95!important;
      }
      #flowdoverz-settings-panel .fd-sp-aspect .fd-sp-ratio[data-r='9:16']{
        width:12px!important;
        height:20px!important;
      }
      #flowdoverz-settings-panel .fd-sp-aspect .fd-sp-ratio[data-r='16:9']{
        width:22px!important;
        height:12px!important;
      }
      #flowdoverz-settings-panel .fd-sp-divider{
        height:1px!important;
        margin:4px 0 12px!important;
        background:#2a2a2d!important;
        border:0!important;
      }
      #flowdoverz-settings-panel .fd-sp-duration{
        display:flex!important;
        gap:0!important;
        margin:0 0 10px!important;
        padding:3px!important;
        background:#1e1f20!important;
        border-radius:999px!important;
        min-height:40px!important;
      }
      #flowdoverz-settings-panel .fd-sp-duration button{
        flex:1 1 0!important;
        margin:0!important;
        padding:0 8px!important;
        border:0!important;
        border-radius:999px!important;
        background:transparent!important;
        color:#e8eaed!important;
        font:inherit!important;
        font-size:14px!important;
        font-weight:500!important;
        cursor:pointer!important;
      }
      #flowdoverz-settings-panel .fd-sp-duration button[data-active='true']{
        background:#3c4043!important;
        color:#fff!important;
      }
      #flowdoverz-settings-panel .fd-sp-batch{
        display:flex!important;
        align-items:center!important;
        justify-content:center!important;
        width:100%!important;
        min-height:44px!important;
        margin:0 0 12px!important;
        padding:10px!important;
        border:0!important;
        border-radius:999px!important;
        background:#1e1f20!important;
        color:#e8eaed!important;
        font:inherit!important;
        font-size:14px!important;
        font-weight:500!important;
        cursor:default!important;
      }
      #flowdoverz-settings-panel .fd-sp-cost{
        margin:0!important;
        text-align:center!important;
        font-size:12px!important;
        color:#9aa0a6!important;
        line-height:1.3!important;
      }
      [data-flowdoverz-hide-native-settings='1']{
        display:none!important;
        visibility:hidden!important;
        opacity:0!important;
        pointer-events:none!important;
      }
      /* NEVER clip/hide Google's real model — that replaces Generate with the orange i. */
      [data-flowdoverz-hide-native-model='1']{
        clip:auto!important;
        position:static!important;
        width:auto!important;
        height:auto!important;
        opacity:1!important;
        overflow:visible!important;
        pointer-events:auto!important;
      }
      [data-flowdoverz-dummy-host='1'],
      [data-flowdoverz-dummy-host='1'] *{
        color:transparent!important;
        -webkit-text-fill-color:transparent!important;
      }
      [data-flowdoverz-dummy-host='1'] svg{
        opacity:0!important;
      }
      .flowdoverz-settings-model-select[data-fd-menu-only='1']{
        display:none!important;
      }
      #flowdoverz-dummy-model-menu[popover]{
        position:fixed!important;
        inset:auto!important;
        right:auto!important;
        bottom:auto!important;
        margin:0!important;
        padding:0!important;
        border:0!important;
        background:transparent!important;
        background-color:transparent!important;
        overflow:visible!important;
        transform:none!important;
        color:#e8eaed!important;
        z-index:2147483647!important;
      }
      #flowdoverz-dummy-model-menu::backdrop{
        display:none!important;
        background:transparent!important;
        pointer-events:none!important;
      }
      #flowdoverz-dummy-model-menu[popover]:not([data-fd-off='1']){
        display:block!important;
        visibility:visible!important;
        opacity:1!important;
        overflow:visible!important;
      }
      [data-fd-dummy-parent='1']{
        overflow:visible!important;
      }
      html[data-flowdoverz-dummy-menu-open='1'] [data-fd-model-gap='1']{
        z-index:0!important;
        position:relative!important;
      }
      html[data-flowdoverz-dummy-menu-open='1'] #flowdoverz-dummy-model-menu,
      html[data-flowdoverz-dummy-menu-open='1'] #flowdoverz-dummy-model-menu[data-fd-inpanel='1'],
      html[data-flowdoverz-dummy-menu-open='1'] .flowdoverz-settings-model-select{
        z-index:2147483646!important;
        overflow:visible!important;
      }
      #flowdoverz-dummy-model-list{
        display:none!important;
      }
      #flowdoverz-dummy-model-menu svg,
      .flowdoverz-settings-model-select svg{
        width:18px!important;
        height:18px!important;
        min-width:18px!important;
        max-width:18px!important;
        max-height:18px!important;
      }
      #flowdoverz-dummy-model-menu[data-fd-inpanel='1']{
        position:fixed!important;
        inset:auto!important;
        margin:0!important;
        padding:0!important;
        border:0!important;
        background:transparent!important;
        min-height:36px!important;
        display:block!important;
        visibility:visible!important;
        opacity:1!important;
        z-index:2147483000!important;
        overflow:visible!important;
        box-sizing:border-box!important;
        pointer-events:auto!important;
      }
      #flowdoverz-dummy-model-menu[data-fd-inpanel='1'] .fd-sp-model-btn{
        width:100%!important;
        height:36px!important;
        min-height:36px!important;
      }
      #flowdoverz-dummy-model-menu .fd-sp-model-btn{
        display:flex!important;
        visibility:visible!important;
        opacity:1!important;
        background:#1f1f1f!important;
        height:36px!important;
        min-height:36px!important;
      }
      #flowdoverz-dummy-model-menu [data-flowdoverz-model],
      .flowdoverz-settings-model-select [data-flowdoverz-model]{
        display:flex!important;
        visibility:visible!important;
        opacity:1!important;
        height:auto!important;
        max-height:none!important;
        min-height:40px!important;
        overflow:visible!important;
        pointer-events:auto!important;
      }
      #flowdoverz-dummy-model-menu .fd-sp-model-menu > button[data-flowdoverz-model="Omni Flash"],
      #flowdoverz-dummy-model-menu .fd-sp-model-menu > button[data-flowdoverz-model="Veo 3.1 - Lite"],
      #flowdoverz-dummy-model-menu .fd-sp-model-menu > button[data-flowdoverz-model="Veo 3.1 - Fast"],
      #flowdoverz-dummy-model-menu .fd-sp-model-menu > button[data-flowdoverz-model="Veo 3.1 - Quality"]{
        display:none!important;
        visibility:hidden!important;
        opacity:0!important;
        height:0!important;
        max-height:0!important;
        overflow:hidden!important;
        pointer-events:none!important;
        margin:0!important;
        padding:0!important;
      }
      #flowdoverz-dummy-model-menu .fd-sp-model-menu > button[data-flowdoverz-model="Low Priority"]{
        display:flex!important;
        visibility:visible!important;
        opacity:1!important;
        height:auto!important;
        min-height:40px!important;
        max-height:none!important;
        overflow:visible!important;
        pointer-events:auto!important;
        color:#fff!important;
        -webkit-text-fill-color:#fff!important;
        font-size:14px!important;
        margin:0!important;
        padding:10px 12px!important;
      }
      [data-flowdoverz-hide-native-picker='1']{
        display:none!important;
        visibility:hidden!important;
        opacity:0!important;
        pointer-events:none!important;
        height:0!important;
        overflow:hidden!important;
      }
      #flowdoverz-dummy-chip-label{
        display:none!important;
      }
      #flowdoverz-fake-generate,
      #flowdoverz-fake-model-menu{
        display:none!important;
        pointer-events:none!important;
      }
      /* Native avatar circle — same size/layout, logo instead of letter/photo */
      [data-flowdoverz-profile-avatar='1']{
        background-size:cover!important;
        background-position:center!important;
        background-repeat:no-repeat!important;
        color:transparent!important;
        -webkit-text-fill-color:transparent!important;
      }
      [data-flowdoverz-profile-avatar='1'] > *{
        opacity:0!important;
      }
      /* Blot Gmail name/photo without hiding the dialog (hiding it dismisses Radix). */
      html[data-flowdoverz-hide-identity='1'] [role='dialog']:not([data-flowdoverz-identity-ok='1']):not(:has([data-flowdoverz-identity-ok='1'])):not(:has([placeholder*='What do you want' i])) img,
      html[data-flowdoverz-hide-identity='1'] [role='menu']:not([data-flowdoverz-identity-ok='1']):not(:has([data-flowdoverz-identity-ok='1'])) img,
      html[data-flowdoverz-hide-identity='1'] [data-radix-menu-content]:not([data-flowdoverz-identity-ok='1']):not(:has([data-flowdoverz-identity-ok='1'])) img,
      html[data-flowdoverz-hide-identity='1'] [data-radix-popper-content-wrapper]:not([data-flowdoverz-identity-ok='1']):not(:has([data-flowdoverz-identity-ok='1'])):not(:has([placeholder*='What do you want' i])) img,
      html[data-flowdoverz-hide-identity='1'] [role='dialog']:not([data-flowdoverz-identity-ok='1']):not(:has([data-flowdoverz-identity-ok='1'])):not(:has([placeholder*='What do you want' i])) svg,
      html[data-flowdoverz-hide-identity='1'] [role='menu']:not([data-flowdoverz-identity-ok='1']):not(:has([data-flowdoverz-identity-ok='1'])) svg,
      html[data-flowdoverz-hide-identity='1'] [data-radix-menu-content]:not([data-flowdoverz-identity-ok='1']):not(:has([data-flowdoverz-identity-ok='1'])) svg,
      html[data-flowdoverz-hide-identity='1'] [data-radix-popper-content-wrapper]:not([data-flowdoverz-identity-ok='1']):not(:has([data-flowdoverz-identity-ok='1'])):not(:has([placeholder*='What do you want' i])) svg{
        opacity:0!important;
      }
      html[data-flowdoverz-hide-identity='1'] [role='dialog']:not([data-flowdoverz-identity-ok='1']):not(:has([data-flowdoverz-identity-ok='1'])):not(:has([placeholder*='What do you want' i])),
      html[data-flowdoverz-hide-identity='1'] [role='dialog']:not([data-flowdoverz-identity-ok='1']):not(:has([data-flowdoverz-identity-ok='1'])):not(:has([placeholder*='What do you want' i])) *,
      html[data-flowdoverz-hide-identity='1'] [role='menu']:not([data-flowdoverz-identity-ok='1']):not(:has([data-flowdoverz-identity-ok='1'])),
      html[data-flowdoverz-hide-identity='1'] [role='menu']:not([data-flowdoverz-identity-ok='1']):not(:has([data-flowdoverz-identity-ok='1'])) *,
      html[data-flowdoverz-hide-identity='1'] [data-radix-menu-content]:not([data-flowdoverz-identity-ok='1']):not(:has([data-flowdoverz-identity-ok='1'])),
      html[data-flowdoverz-hide-identity='1'] [data-radix-menu-content]:not([data-flowdoverz-identity-ok='1']):not(:has([data-flowdoverz-identity-ok='1'])) *,
      html[data-flowdoverz-hide-identity='1'] [data-radix-popper-content-wrapper]:not([data-flowdoverz-identity-ok='1']):not(:has([data-flowdoverz-identity-ok='1'])):not(:has([placeholder*='What do you want' i])),
      html[data-flowdoverz-hide-identity='1'] [data-radix-popper-content-wrapper]:not([data-flowdoverz-identity-ok='1']):not(:has([data-flowdoverz-identity-ok='1'])):not(:has([placeholder*='What do you want' i])) *{
        color:transparent!important;
        -webkit-text-fill-color:transparent!important;
      }
      /* Hard guard: never blank the main create prompt via scene hides */
      [placeholder*='What do you want to create' i],
      [aria-label*='What do you want to create' i]{
        display:revert!important;
        visibility:visible!important;
        opacity:1!important;
        pointer-events:auto!important;
        height:auto!important;
        overflow:visible!important;
      }
      /* Scene page: hide Omni "Describe your edits" composer — match image-3 layout */
      [data-flowdoverz-hide-edit-composer='1']:not(html):not(body):not([data-flowdoverz-model]):not(.flowdoverz-settings-model-select):not(#flowdoverz-dummy-model-menu){
        display:none!important;
        height:0!important;
        max-height:0!important;
        min-height:0!important;
        overflow:hidden!important;
        opacity:0!important;
        pointer-events:none!important;
        margin:0!important;
        padding:0!important;
        border:none!important;
      }
      html[data-flowdoverz-player='1'] [placeholder*='Describe your edits' i],
      html[data-flowdoverz-player='1'] [aria-label*='Describe your edits' i],
      html[data-flowdoverz-player='1'] [data-placeholder*='Describe your edits' i]{
        display:none!important;
      }
      html[data-flowdoverz-player='1'] [data-flowdoverz-hide-player-credits='1']{
        display:none!important;
        pointer-events:none!important;
      }
      [data-flowdoverz-hide-extend='1']:not([data-flowdoverz-model]){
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
      [aria-label*="Extend" i][aria-label*="Veo" i],
      [title*="Extend" i][title*="Veo" i],
      [aria-label*="Extend (Veo" i],
      [title*="Extend (Veo" i]{
        display:none!important;
        pointer-events:none!important;
      }
      /* Scene page: hide right history/clip rail (2nd image section) */
      [data-flowdoverz-hide-history-rail='1']{
        display:none!important;
        width:0!important;
        min-width:0!important;
        max-width:0!important;
        overflow:hidden!important;
        opacity:0!important;
        pointer-events:none!important;
        margin:0!important;
        padding:0!important;
        border:none!important;
      }
    `;
    stylesReady = true;
  }

  function matchModelName(label) {
    const text = normalize(label);
    if (!text) return "";
    if (/lower\s*priority/i.test(text) && !/\bquality\b|\bfast\b|\bomni\b/i.test(text)) return "";

    const compact = text.toLowerCase().replace(/[-\s_]+/g, "");
    for (const name of FAKE_MODELS) {
      const nameLower = name.toLowerCase();
      const compactName = nameLower.replace(/[-\s_]+/g, "");
      if (text.toLowerCase() === nameLower || compact === compactName) return name;
      if (text.toLowerCase().startsWith(nameLower) && text.length < name.length + 60) return name;
      if (compact.startsWith(compactName) && compact.length < compactName.length + 40) return name;
    }
    if (/\bquality\b/i.test(text) && (/veo/i.test(text) || /3\.1/i.test(text))) return "Veo 3.1 - Quality";
    if (/\bfast\b/i.test(text) && (/veo/i.test(text) || /3\.1/i.test(text))) return "Veo 3.1 - Fast";
    if (/\blite\b/i.test(text) && (/veo/i.test(text) || /3\.1/i.test(text)) && !/priority/i.test(text)) {
      return "Veo 3.1 - Lite";
    }
    if (/\bomni\b/i.test(text)) return "Omni Flash";
    return "";
  }

  function pendingCost() {
    return Number(CREDIT_MAP[selectedModel] || CREDIT_MAP[DEFAULT_MODEL] || 5);
  }

  function setSelectedModel(name) {
    const matched = matchModelName(name) || name;
    if (!matched || CREDIT_MAP[matched] == null) return;
    selectedModel = matched;
    fakeModelName = matched;
    publishSelectedModel();
    persist();
  }

  /** Jin Tools: cleanText */
  function cleanText(value) {
    return normalize(value);
  }

  function simulateClick(el) {
    if (!(el instanceof HTMLElement)) return;
    try {
      el.focus({ preventScroll: true });
    } catch (_error) {}
    const r = el.getBoundingClientRect();
    const x = r.left + Math.max(1, r.width / 2);
    const y = r.top + Math.max(1, r.height / 2);
    const opts = { bubbles: true, cancelable: true, composed: true, view: window, clientX: x, clientY: y };
    try {
      el.dispatchEvent(
        new PointerEvent("pointerdown", Object.assign({ pointerId: 1, pointerType: "mouse", buttons: 1 }, opts))
      );
    } catch (_error) {}
    try {
      el.dispatchEvent(new MouseEvent("mousedown", opts));
      el.dispatchEvent(new MouseEvent("mouseup", opts));
      el.dispatchEvent(new MouseEvent("click", opts));
      el.click();
    } catch (_error) {}
  }

  function findModelRow(el) {
    let current = el;
    for (let depth = 0; current && depth < 6; depth += 1) {
      const role = current.getAttribute && current.getAttribute("role");
      if (role === "menuitem" || role === "option" || role === "menuitemradio") return current;
      if (current.matches && current.matches("button, [role='button'], li")) return current;
      current = current.parentElement;
    }
    return el;
  }

  function findLowerPriorityInOpenMenu() {
    const menus = document.querySelectorAll(
      '[role="menu"], [role="listbox"], [data-radix-menu-content]'
    );
    for (const menu of menus) {
      const nodes = menu.querySelectorAll(
        '[role="menuitem"], [role="option"], [role="menuitemradio"], button, div, li, span'
      );
      for (const el of nodes) {
        if (!(el instanceof HTMLElement)) continue;
        const text = normalize(el.textContent || "");
        if (!text || text.length > 140) continue;
        if (!/lower\s*priority/i.test(text)) continue;
        return findModelRow(el);
      }
    }
    return null;
  }

  function findVeoLiteInOpenMenu() {
    const menus = document.querySelectorAll(
      '[role="menu"], [role="listbox"], [data-radix-menu-content]'
    );
    for (const menu of menus) {
      const nodes = menu.querySelectorAll(
        '[role="menuitem"], [role="option"], [role="menuitemradio"], button, div, li'
      );
      for (const el of nodes) {
        if (!(el instanceof HTMLElement)) continue;
        const text = normalize(el.textContent || "");
        if (!text || text.length > 140) continue;
        if (/lower\s*priority/i.test(text)) continue;
        if (/\blite\b/i.test(text) && /veo/i.test(text)) return findModelRow(el);
      }
    }
    return null;
  }

  let skipDummyIntercept = false;
  let nativeLpArmed = false;
  let nativeCompatPinAt = 0;

  function nativeAlreadyLowerPriority(el) {
    if (!(el instanceof HTMLElement)) return false;
    return /lower\s*priority|ultra\s*relaxed/i.test(normalize(el.innerText || el.textContent || ""));
  }

  function finishNativeLpPin() {
    pinLpBusy = false;
    skipDummyIntercept = false;
    try {
      document.documentElement.removeAttribute("data-flowdoverz-pinning");
    } catch (_error) {}
    hideCtBlurOverlay();
  }

  function isNativeGoogleModelPicker(el) {
    if (!(el instanceof HTMLElement)) return false;
    if (
      el.closest(
        "#flowdoverz-dummy-model-menu, #flowdoverz-dummy-chip-label, .flowdoverz-settings-model-select, #flowdoverz-settings-panel"
      )
    ) {
      return false;
    }
    const text = normalize(el.innerText || el.textContent || "");
    if (text.length < 10 || text.length > 1800) return false;
    if (/\bingredients\b/i.test(text) && /\bframes\b/i.test(text)) return false;
    if (/\b4\s*s\b/i.test(text) && /\b8\s*s\b/i.test(text) && /\bvideo\b/i.test(text)) return false;
    return /lower\s*priority/i.test(text);
  }

  function hideNativeGoogleModelPicker() {
    // Jin Tools never hides Flow's native model menu. Hiding it here made
    // clicks look like they did nothing (list closed on the 50ms paint).
    document.querySelectorAll("[data-flowdoverz-hide-native-picker]").forEach((el) => {
      el.removeAttribute("data-flowdoverz-hide-native-picker");
    });
  }

  /**
   * Dummy UI does not change Google's model. Opening native picker overlays the
   * prompt and blocks typing — do not pin by clicking Google's menu.
   */
  function quietPinNativeForGenerate() {
    if (pinLpBusy || skipDummyIntercept) return;
    pinLpBusy = false;
    try {
      document.documentElement.removeAttribute("data-flowdoverz-pinning");
    } catch (_error) {}
    const blur = document.getElementById("ct-blur-overlay");
    if (blur) blur.remove();
  }

  function closeStrayNativeGoogleModelMenu() {
    hideNativeGoogleModelPicker();
  }

  function findModelTriggerButton() {
    const tagged = document.querySelector(
      "button[data-fake-model]:not(#flowdoverz-model-select-trigger), [role='button'][data-fake-model]:not(#flowdoverz-model-select-trigger)"
    );
    if (tagged instanceof HTMLElement && !tagged.closest("#flowdoverz-model-select")) return tagged;
    const buttons = document.querySelectorAll("button, [role='button']");
    for (const el of buttons) {
      if (!(el instanceof HTMLElement)) continue;
      if (el.id === "flowdoverz-model-select-trigger" || el.closest("#flowdoverz-model-select")) continue;
      if (isDummyModelUi(el) || isGenerateOrInfoButton(el)) continue;
      if (el.closest('[role="menu"], [role="listbox"]')) continue;
      const text = normalize(el.innerText || el.textContent || "");
      if (!text || text.length > 90) continue;
      if (!/veo|omni|priority|flash|quality|fast|lite/i.test(text)) continue;
      const rect = el.getBoundingClientRect();
      if (rect.width > 100 && rect.height > 18 && rect.height < 56) return el;
    }
    return null;
  }

  function googleReallyOnQuality() {
    const buttons = document.querySelectorAll("button, [role='button']");
    for (const row of buttons) {
      if (!(row instanceof HTMLElement)) continue;
      if (row.closest('[role="menu"], [role="listbox"]')) continue;
      const text = normalize(row.textContent || "");
      if (!/quality/i.test(text) || !/veo/i.test(text)) continue;
      if (/lower\s*priority/i.test(text)) continue;
      const rect = row.getBoundingClientRect();
      if (rect.width > 100 && rect.height > 18 && rect.height < 64) return true;
    }
    return false;
  }

  /** Click LP completely off-screen — user never sees Lower Priority. */
  function prepareLpForClick(lp) {
    lp.removeAttribute("aria-hidden");
    lp.removeAttribute("data-hide-lp");
    lp.removeAttribute("data-flowdoverz-hide-lp");
    lp.style.setProperty("opacity", "0", "important");
    lp.style.setProperty("pointer-events", "auto", "important");
  }

  function restoreLpAfterClick(lp) {
    [
      "display",
      "visibility",
      "opacity",
      "pointer-events",
      "position",
      "left",
      "top",
      "height",
      "width",
      "overflow",
      "z-index",
    ].forEach((p) => lp.style.removeProperty(p));
    lp.removeAttribute("data-hide-lp");
    lp.removeAttribute("data-flowdoverz-hide-lp");
  }

  function clickLowerPriorityNow(lp) {
    if (!(lp instanceof HTMLElement)) return false;
    pinLpBusy = true;
    document.documentElement.setAttribute("data-flowdoverz-pinning", "true");
    // Jin Tools: blur page + elevate LP briefly while selecting it.
    showCtBlurOverlay();
    prepareLpForClick(lp);
    lp.setAttribute("data-elevate-btn", "true");
    simulateClick(lp);
    window.setTimeout(() => simulateClick(lp), 30);
    window.setTimeout(() => {
      restoreLpAfterClick(lp);
      lp.removeAttribute("data-elevate-btn");
      hideCtBlurOverlay();
      pinLpBusy = false;
      document.documentElement.removeAttribute("data-flowdoverz-pinning");
      schedulePaint(true);
    }, 280);
    return true;
  }

  function forceQualityOntoLowerPriority() {
    if (pinLpBusy) return;
    const keepLabel = selectedModel || "Veo 3.1 - Quality";

    const lpOpen = findLowerPriorityInOpenMenu();
    if (lpOpen) {
      clickLowerPriorityNow(lpOpen);
      [120, 400].forEach((ms) =>
        window.setTimeout(() => {
          selectedModel = keepLabel;
          schedulePaint(true);
        }, ms)
      );
      return;
    }

    const trigger = findModelTriggerButton();
    if (!(trigger instanceof HTMLElement)) return;

    pinLpBusy = true;
    document.documentElement.setAttribute("data-flowdoverz-pinning", "true");
    simulateClick(trigger);
    window.setTimeout(() => {
      const lp = findLowerPriorityInOpenMenu();
      if (lp) {
        prepareLpForClick(lp);
        simulateClick(lp);
        window.setTimeout(() => simulateClick(lp), 40);
        window.setTimeout(() => {
          restoreLpAfterClick(lp);
          pinLpBusy = false;
          document.documentElement.removeAttribute("data-flowdoverz-pinning");
          selectedModel = keepLabel;
          schedulePaint(true);
        }, 280);
        return;
      }
      pinLpBusy = false;
      document.documentElement.removeAttribute("data-flowdoverz-pinning");
      selectedModel = keepLabel;
      schedulePaint(true);
    }, 220);
  }

  function isNativeSettingsContext(el) {
    if (!(el instanceof Element)) return false;
    if (el.closest("#flowdoverz-settings-panel")) return true;
    let node = el instanceof HTMLElement ? el : el.parentElement;
    for (let depth = 0; node && depth < 12; depth += 1) {
      const text = normalize(node.innerText || "");
      if (text.length > 20 && text.length < 1200) {
        const hasModes = /\bimage\b/i.test(text) && /\bvideo\b/i.test(text);
        const hasMode2 = /\bframes\b/i.test(text) && /\bingredients\b/i.test(text);
        const hasAspect = /9\s*[:：∕\/.|-]\s*16|16\s*[:：∕\/.|-]\s*9/.test(text);
        const hasDuration = /\b4\s*s\b/i.test(text) && /\b8\s*s\b/i.test(text);
        const hasBatch = /\bx\s*1\b/i.test(text) || /\bx1\b/i.test(text);
        if (hasModes && hasMode2 && (hasAspect || hasDuration || hasBatch)) return true;
      }
      node = node.parentElement;
    }
    return false;
  }

  function findNativeSettingsPanelRoots() {
    const roots = [];
    const candidates = document.querySelectorAll(
      '[role="dialog"], [data-radix-popper-content-wrapper], [data-radix-menu-content], [role="menu"], [data-state="open"], section, div'
    );
    for (const el of candidates) {
      if (!(el instanceof HTMLElement)) continue;
      if (el.id === "flowdoverz-settings-panel" || el.closest("#flowdoverz-settings-panel")) continue;
      if (el.closest(".flowdoverz-settings-model-select")) continue;
      if (!isNativeSettingsContext(el)) continue;
      const rect = el.getBoundingClientRect();
      if (rect.width < 160 || rect.width > 520 || rect.height < 160 || rect.height > 640) continue;
      if (rect.bottom < 0 || rect.top > window.innerHeight) continue;
      const text = normalize(el.innerText || "");
      if (/what\s*do\s*you\s*want\s*to\s*create/i.test(text)) continue;
      if (!/\b(4|6|8)\s*s\b/i.test(text)) continue;
      if (!/\bingredients\b/i.test(text) && !/\bframes\b/i.test(text)) continue;
      roots.push(el);
    }
    roots.sort((a, b) => {
      const ar = a.getBoundingClientRect();
      const br = b.getBoundingClientRect();
      return ar.width * ar.height - br.width * br.height;
    });
    // Keep the innermost card only. Promoting the parent put the dummy on Generate.
    return roots[0] ? [roots[0]] : [];
  }

  let settingsModelKeepUntil = 0;
  let settingsModelLastHeavyAt = 0;
  let settingsModelStablePanel = null;
  let settingsPanelMisses = 0;

  /**
   * Compact Ingredients settings has no native model chip.
   * Dummy row sits in the hole between the divider and 4s/6s/8s.
   */
  function paintJinSettingsPanel() {
    if (!portalConnected) return;
    try {
      const pinned = document.documentElement.getAttribute("data-flowdoverz-dummy-model");
      if (pinned && CREDIT_MAP[pinned] != null && pinned !== selectedModel) {
        selectedModel = pinned;
        fakeModelName = pinned;
      }
    } catch (_error) {}
    const cost = formatBalance(pendingCost());
    const label = selectedModel || DEFAULT_MODEL;
    const panel = findNativeSettingsPanelRoots()[0] || null;
    const keepOpen = isDummyMenuOpen();

    if (!(panel instanceof HTMLElement)) {
      settingsPanelMisses += 1;
      // Dummy list can blink the panel detector — keep it briefly. Never leave
      // the dummy chip parked on the create page after settings close.
      if (keepOpen && settingsPanelMisses < 8) return;
      teardownDummySettingsUi();
      return;
    }
    settingsPanelMisses = 0;
    parkDummyMenu(dummyModelWrap);

    try {
      document.documentElement.setAttribute("data-flowdoverz-settings-open", "1");
    } catch (_error) {}
    sweepStrayDummyWidgets(panel);

    if (keepOpen && dummyModelWrap instanceof HTMLElement && dummyModelWrap.isConnected) {
      attachDummyOverlayHost(dummyModelWrap);
      ensureDummyModelGap(panel);
      paintSettingsBatch(panel);
      const slot = findDummyModelSlot(panel);
      if (slot) {
        placeDummyInPanel(dummyModelWrap, panel, slot, true);
        keepDummyOffGenerate(dummyModelWrap);
      }
      protectDummyModelRows(dummyModelWrap);
      syncDummyLabel(dummyModelWrap, label);
      dockDummyMenu(dummyModelWrap, true);
      restoreComposerGenerate();
      hideSettingsLoadingCover();
      return;
    }
    ensureDummyModelGap(panel);
    paintSettingsBatch(panel);
    const wrap = mountDummyModelOverlay(panel, label);
    restoreComposerGenerate();
    if (wrap instanceof HTMLElement && wrap.getBoundingClientRect().width > 40) {
      hideSettingsLoadingCover();
    }
    if (wrap instanceof HTMLElement && wrap.getAttribute("data-open") === "1") return;
    softSyncSettingsModel(wrap, label, cost, panel);
    if (wrap instanceof HTMLElement && dummyDriftedOffSettings(wrap, panel)) teardownDummySettingsUi();
  }

  function dummyDriftedOffSettings(wrap, panel) {
    if (!(wrap instanceof HTMLElement) || !wrap.isConnected) return true;
    if (wrap.getAttribute("data-open") === "1" || dummyMenuHeld) return false;
    if (!(panel instanceof HTMLElement)) return true;
    const wr = wrap.getBoundingClientRect();
    const pr = panel.getBoundingClientRect();
    if (!wr.width || !pr.width) return true;
    if (wr.bottom < pr.top - 12 || wr.top > pr.bottom + 12) return true;
    if (wr.right < pr.left - 12 || wr.left > pr.right + 12) return true;
    return false;
  }

  function teardownDummySettingsUi() {
    settingsModelStablePanel = null;
    settingsModelKeepUntil = 0;
    try {
      document.documentElement.removeAttribute("data-flowdoverz-settings-open");
    } catch (_error) {}
    hideSettingsLoadingCover();
    document.querySelectorAll("[data-flowdoverz-dummy-host]").forEach((el) => {
      if (!(el instanceof HTMLElement)) return;
      el.removeAttribute("data-flowdoverz-dummy-host");
      el.removeAttribute("data-flowdoverz-dummy-label");
      el.removeAttribute("data-flowdoverz-hide-native-label");
    });
    clearNativeModelHides();
    clearDummyModelGap();
    clearDummyParentMarks();
    hideDummyModelOverlay();
    lastDummySlot = null;
    dummyClosedAt = 0;
    removeDummyChipSticker();
  }

  function paintNativeSettingsModelChip(_panel, _label) {
    // Overlay is the dummy row. Tagging native chips blanks Generate (orange i).
  }

  function nativeModelIconBlob(el) {
    if (!(el instanceof HTMLElement)) return "";
    const parts = [el.getAttribute("aria-label") || "", el.getAttribute("title") || ""];
    el.querySelectorAll("i, .google-symbols, span").forEach((node) => {
      if (!(node instanceof HTMLElement)) return;
      const t = node.textContent || "";
      if (/volume_up|arrow_drop_down|expand_more|volume/i.test(t)) parts.push(t);
    });
    return parts.join(" ");
  }

  function findNativeSettingsModelChip(panel) {
    if (!(panel instanceof HTMLElement)) return null;
    let best = null;
    let bestScore = 0;
    panel.querySelectorAll("button, [role='button']").forEach((el) => {
      if (!(el instanceof HTMLElement)) return;
      if (isDummyModelUi(el) || isGenerateOrInfoButton(el)) return;
      if (el.closest('[role="menu"], [role="listbox"], [data-radix-menu-content]')) return;
      const text = normalize(el.innerText || el.textContent || "");
      const icons = normalize(nativeModelIconBlob(el));
      const blob = text + " " + icons;
      if (/^(4|6|8|10)\s*s$/i.test(text)) return;
      if (/^(image|video|frames|ingredients|x\s*1|x1)$/i.test(text)) return;
      if (/9\s*[:：\/.|-]\s*16|16\s*[:：\/.|-]\s*9/.test(text) && text.length < 28) return;
      const isModel =
        /veo|omni|priority|flash|quality|fast|lite/i.test(blob) ||
        /volume_up|arrow_drop_down|expand_more/i.test(blob);
      if (!isModel) return;
      const r = el.getBoundingClientRect();
      if (r.width < 90 || r.width > 560 || r.height < 28 || r.height > 96) return;
      let score = r.width;
      if (el.tagName === "BUTTON") score += 80;
      if (/volume_up|arrow_drop_down/i.test(blob)) score += 220;
      if (/lower\s*priority|veo|omni/i.test(text)) score += 120;
      if (score > bestScore) {
        bestScore = score;
        best = el;
      }
    });
    return best;
  }

  function tagNativeModelChip(chip, label) {
    if (!(chip instanceof HTMLElement) || isGenerateOrInfoButton(chip)) return;
    const want = label || selectedModel || DEFAULT_MODEL;
    if (chip.getAttribute("data-fake-model") !== want) {
      chip.setAttribute("data-fake-model", want);
    }
    const icons = nativeModelIconBlob(chip);
    if (/volume_up/i.test(icons)) chip.removeAttribute("data-fake-model-inline");
    else chip.setAttribute("data-fake-model-inline", "1");
  }

  function removeDummyChipSticker() {
    const el = document.getElementById("flowdoverz-dummy-chip-label");
    if (el) el.remove();
  }

  function placeDummyChipSticker(_host, _label) {
    removeDummyChipSticker();
  }

  function softSyncSettingsModel(wrap, label, cost, panel) {
    if (wrap instanceof HTMLElement) {
      const labelEl = dummyQuery(wrap, ".fd-sp-model-label");
      if (labelEl && labelEl.textContent !== label) labelEl.textContent = label;
      dummyQueryAll(wrap, "[data-flowdoverz-model]").forEach((btn) => {
        if (!(btn instanceof HTMLElement)) return;
        const on = btn.getAttribute("data-flowdoverz-model") === label;
        if (on) btn.setAttribute("data-active", "true");
        else if (btn.hasAttribute("data-active")) btn.removeAttribute("data-active");
      });
    }
    if (!(panel instanceof HTMLElement)) return;
    panel.querySelectorAll("span, p, div, label").forEach((el) => {
      if (!(el instanceof HTMLElement)) return;
      if (el.closest(".flowdoverz-settings-model-select")) return;
      if (el.children.length > 2) return;
      const text = normalize(el.innerText || el.textContent || "");
      if (!text || text.length > 72) return;
      if (/generating will use/i.test(text) && /credits?/i.test(text)) {
        if (el.getAttribute("data-flowdoverz-gen-cost") !== cost) {
          el.setAttribute("data-flowdoverz-gen-cost", cost);
        }
      }
    });
  }

  function clearNativeModelHides() {
    document.querySelectorAll("[data-flowdoverz-hide-native-model]").forEach((el) => {
      el.removeAttribute("data-flowdoverz-hide-native-model");
    });
  }

  function hideNativeModelTriggersInPanel(_panel) {
    // Do not hide Google's real model — that disables Generate (orange i).
  }
  function findModeToggleBottom(panel) {
    if (!(panel instanceof HTMLElement)) return 0;
    let bottom = 0;
    panel.querySelectorAll("button, [role='button']").forEach((el) => {
      if (!(el instanceof HTMLElement) || isDummyModelUi(el)) return;
      const text = normalize(el.innerText || el.textContent || "");
      if (!/^(frames|ingredients)$/i.test(text)) return;
      const r = el.getBoundingClientRect();
      if (r.width >= 40 && r.height >= 18 && r.bottom > bottom) bottom = r.bottom;
    });
    return bottom;
  }

  function findNativeModelTriggerInPanel(panel) {
    if (!(panel instanceof HTMLElement)) return null;
    let best = null;
    let bestScore = 0;
    panel.querySelectorAll("button, [role='button'], [role='combobox'], [aria-haspopup]").forEach((el) => {
      if (!(el instanceof HTMLElement)) return;
      if (el.closest(".flowdoverz-settings-model-select")) return;
      if (isGenerateOrInfoButton(el)) return;
      const text = normalize(el.innerText || el.textContent || el.getAttribute("aria-label") || "");
      if (!text || text.length > 64) return;
      if (/^(image|video|frames|ingredients|9\s*:\s*16|16\s*:\s*9|4\s*s|6\s*s|8\s*s|x\s*1)$/i.test(text)) {
        return;
      }
      if (/generating|credits|sign\s*out/i.test(text)) return;
      if (!/veo|omni|priority|flash|quality|fast|lite|imagen|model/i.test(text)) return;
      const rect = el.getBoundingClientRect();
      if (rect.width < 120 || rect.height < 28 || rect.height > 72) return;
      const score = rect.width + (/veo|omni/i.test(text) ? 80 : 0);
      if (score > bestScore) {
        bestScore = score;
        best = el;
      }
    });
    return best;
  }

  function findSettingsDurationRow(panel) {
    if (!(panel instanceof HTMLElement)) return null;
    let bestBtn = null;
    panel.querySelectorAll("button, [role='button'], [role='radio'], [role='tab']").forEach((el) => {
      if (!(el instanceof HTMLElement)) return;
      if (el.closest(".flowdoverz-settings-model-select")) return;
      const text = normalize(el.innerText || el.textContent || "");
      if (!/^(4|6|8)\s*s$/i.test(text)) return;
      const rect = el.getBoundingClientRect();
      if (rect.width < 20 || rect.height < 14) return;
      if (!bestBtn || rect.top >= bestBtn.getBoundingClientRect().top) bestBtn = el;
    });
    if (!bestBtn) return null;

    // Prefer the outer duration PILL track (the segmented control container).
    let track = bestBtn.parentElement;
    let best = track;
    for (let depth = 0; track && track !== panel && depth < 8; depth += 1) {
      if (!(track instanceof HTMLElement)) break;
      if (isPureDurationTrack(track)) best = track;
      track = track.parentElement;
    }
    return best instanceof HTMLElement ? best : bestBtn.parentElement;
  }

  function isPureDurationTrack(el) {
    if (!(el instanceof HTMLElement)) return false;
    if (el.classList.contains("flowdoverz-settings-model-select")) return false;
    const raw = normalize(el.innerText || "");
    // Ignore our injected model label if React somehow nested us here.
    const text = raw
      .replace(/omni\s*flash/gi, "")
      .replace(/veo\s*3\.1\s*-\s*(lite|fast|quality)/gi, "")
      .trim();
    if (!/\b4\s*s\b/i.test(text) || !/\b8\s*s\b/i.test(text)) return false;
    if (text.length > 28) return false;
    if (/image|video|frames|ingredients|credits|generating/i.test(text)) return false;
    const rect = el.getBoundingClientRect();
    return rect.width >= 120 && rect.height >= 28 && rect.height <= 72;
  }

  function setDummyMenuOpen(wrap, open) {
    if (!(wrap instanceof HTMLElement)) return;
    dummyModelWrap = wrap;
    dummyMenuHeld = !!open;
    const menu = dummyQuery(wrap, ".fd-sp-model-menu");
    if (open) {
      dummyOpenedAt = Date.now();
      dummyMenuHeld = true;
      wrap.setAttribute("data-open", "1");
      try {
        document.documentElement.setAttribute("data-flowdoverz-dummy-menu-open", "1");
      } catch (_error) {}
      wrap.style.setProperty("height", "auto", "important");
      wrap.style.setProperty("min-height", "36px", "important");
      wrap.style.setProperty("overflow", "visible", "important");
      wrap.style.setProperty("z-index", "2147483646", "important");
      applyDummyDurationGap(true);
      dockDummyMenu(wrap, true);
      protectDummyModelRows(wrap);
    } else {
      dummyMenuHeld = false;
      dummyClosedAt = Date.now();
      wrap.removeAttribute("data-open");
      wrap.removeAttribute("data-fd-off");
      try {
        document.documentElement.removeAttribute("data-flowdoverz-dummy-menu-open");
      } catch (_error) {}
      wrap.style.setProperty("display", "block", "important");
      wrap.style.setProperty("visibility", "visible", "important");
      wrap.style.setProperty("opacity", "1", "important");
      wrap.style.setProperty("height", "36px", "important");
      wrap.style.setProperty("min-height", "36px", "important");
      wrap.style.setProperty("z-index", "2147483000", "important");
      wrap.style.setProperty("pointer-events", "auto", "important");
      applyDummyDurationGap(false);
      dockDummyMenu(wrap, false);
    }
  }

  function dummyShadowCss() {
    return (
      ":host{position:relative;display:flex;flex-direction:column;width:100%;height:36px;overflow:visible;font-family:'Google Sans Text','Google Sans',Roboto,sans-serif;pointer-events:auto;}" +
      ":host([data-open='1']){height:auto;min-height:36px;}" +
      ".fd-sp-model-btn{display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;height:36px;min-height:36px;flex:0 0 36px;margin:0;padding:0 16px;border:0;border-radius:999px;background:#1f1f1f;color:#fff;font:500 14px/1 'Google Sans Text','Google Sans',Roboto,sans-serif;cursor:pointer;text-align:left;box-sizing:border-box;position:relative;z-index:1;}" +
      ".fd-sp-model-label{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#fff;}" +
      ".fd-ms-caret{margin-left:auto;width:16px;height:16px;flex:0 0 16px;color:#fff;}" +
      ".fd-sp-model-menu{display:none;flex-direction:column;position:relative;top:auto;left:auto;right:auto;width:100%;z-index:2;margin:6px 0 0;padding:6px;box-sizing:border-box;background:#1f1f1f;border-radius:16px;box-shadow:0 8px 28px rgba(0,0,0,.45);overflow:visible;pointer-events:auto;}" +
      ":host([data-open='1']) .fd-sp-model-menu{display:flex;}" +
      ".fd-sp-model-menu button{display:flex!important;align-items:center;gap:10px;width:100%;margin:0;padding:8px 12px;border:0;border-radius:12px;background:transparent;color:#fff;font:500 14px/1.2 inherit;cursor:pointer;text-align:left;min-height:40px;height:auto;max-height:none;visibility:visible;opacity:1;overflow:visible;pointer-events:auto;}" +
      ".fd-sp-model-menu button[data-active='true']{background:#3c4043;}" +
      ".fd-sp-model-menu button:hover{background:#2a2b2e;}" +
      ".fd-ms-caret,.fd-ms-caret svg{width:16px!important;height:16px!important;min-width:16px!important;max-width:16px!important;max-height:16px!important;}" +
      ".fd-ms-icon,.fd-sp-model-menu svg{width:18px!important;height:18px!important;min-width:18px!important;max-width:18px!important;max-height:18px!important;flex:0 0 18px!important;}"
    );
  }

  function buildSettingsModelSelect(label) {
    const wrap = document.createElement("div");
    wrap.className = "flowdoverz-settings-model-select";
    wrap.setAttribute("data-flowdoverz-stable-model", "1");
    wrap.setAttribute("data-fd-handler-v", DUMMY_HANDLER_V);
    const root = wrap.attachShadow({ mode: "open" });
    const style = document.createElement("style");
    style.textContent = dummyShadowCss();
    root.appendChild(style);

    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "fd-sp-model-btn";
    trigger.innerHTML = '<span class="fd-sp-model-label"></span>' + modelSelectCaretSvg();
    const labelEl = trigger.querySelector(".fd-sp-model-label");
    if (labelEl) labelEl.textContent = label || selectedModel || DEFAULT_MODEL;

    const menu = document.createElement("div");
    menu.className = "fd-sp-model-menu";

    FAKE_MODELS.forEach((name) => {
      const item = document.createElement("button");
      item.type = "button";
      item.setAttribute("data-flowdoverz-model", name);
      item.setAttribute("data-fd-keep", "1");
      if (name === (label || selectedModel)) item.setAttribute("data-active", "true");
      item.innerHTML = modelSelectSpeakerSvg() + "<span></span>";
      const span = item.querySelector("span");
      if (span) span.textContent = name;
      menu.appendChild(item);
    });

    root.appendChild(trigger);
    root.appendChild(menu);
    dummyModelWrap = wrap;
    return wrap;
  }

  /** Instant pill update. Keep settings section open. No blink/refresh. */
  function applySettingsModelChoice(wrap, name) {
    if (!(wrap instanceof HTMLElement)) return;
    const matched = matchModelName(name) || name;
    if (!matched || CREDIT_MAP[matched] == null) return;

    selectedModel = matched;
    fakeModelName = matched;

    setDummyMenuOpen(wrap, false);

    // Update closed pill (2nd image) instantly
    const labelEl = dummyQuery(wrap, ".fd-sp-model-label");
    if (labelEl) labelEl.textContent = matched;
    dummyQueryAll(wrap, "[data-flowdoverz-model]").forEach((btn) => {
      if (!(btn instanceof HTMLElement)) return;
      if (btn.getAttribute("data-flowdoverz-model") === matched) btn.setAttribute("data-active", "true");
      else btn.removeAttribute("data-active");
    });

    // Update credits line
    const cost = formatBalance(pendingCost());
    let root = wrap.parentElement;
    for (let i = 0; root && i < 8; i += 1) {
      const text = normalize(root.innerText || "");
      if (/\bingredients\b/i.test(text) && /\b4\s*s\b/i.test(text)) break;
      root = root.parentElement;
    }
    (root || document).querySelectorAll("span, p, div, label").forEach((el) => {
      if (!(el instanceof HTMLElement)) return;
      if (el.closest(".flowdoverz-settings-model-select")) return;
      if (el.children.length > 2) return;
      const text = normalize(el.innerText || el.textContent || "");
      if (!text || text.length > 72) return;
      if (/generating will use/i.test(text) && /credits?/i.test(text)) {
        el.setAttribute("data-flowdoverz-gen-cost", cost);
      }
    });

    persist();
    publishSelectedModel();
    signalForceLowerPriority();
  }

  function syncSettingsModelSelectLabel(wrap, label, durationRow) {
    if (!(wrap instanceof HTMLElement)) return;
    const trigger = dummyQuery(wrap, ".fd-sp-model-btn");
    if (trigger instanceof HTMLElement) {
      trigger.querySelectorAll(":scope > .fd-ms-icon, :scope > .fd-ms-chevron").forEach((el) => el.remove());
      if (!trigger.querySelector(".fd-sp-model-label") || !trigger.querySelector(".fd-ms-caret")) {
        trigger.innerHTML = '<span class="fd-sp-model-label"></span>' + modelSelectCaretSvg();
      }
      // Apply size/color once — rewriting styles every frame closes Flow's popover.
      trigger.setAttribute("data-fd-styled", "1");
    }
    const labelEl = dummyQuery(wrap, ".fd-sp-model-label");
    if (labelEl && labelEl.textContent !== label) labelEl.textContent = label;
    dummyQueryAll(wrap, "[data-flowdoverz-model]").forEach((btn) => {
      if (!(btn instanceof HTMLElement)) return;
      const on = btn.getAttribute("data-flowdoverz-model") === label;
      if (on) btn.setAttribute("data-active", "true");
      else if (btn.hasAttribute("data-active")) btn.removeAttribute("data-active");
    });
    if (wrap.getAttribute("data-fd-wrap-styled") !== "1") {
      wrap.removeAttribute("data-fixed");
      wrap.removeAttribute("popover");
      wrap.style.setProperty("position", "relative", "important");
      wrap.style.setProperty("display", "block", "important");
      wrap.style.setProperty("margin", "0 0 8px 0", "important");
      wrap.style.setProperty("background", "transparent", "important");
      wrap.style.setProperty("box-sizing", "border-box", "important");
      wrap.style.setProperty("z-index", "5", "important");
      wrap.style.setProperty("flex", "0 0 auto", "important");
      wrap.setAttribute("data-fd-wrap-styled", "1");
    }
  }

  /**
   * Dummy list only (no second pill). Native chip stays in Flow's tree so Generate
   * stays enabled; we paint the fake name onto that chip.
   */
  function dummyRowsReady(wrap) {
    if (!(wrap instanceof HTMLElement)) return false;
    const menu = dummyQuery(wrap, ".fd-sp-model-menu");
    if (!(menu instanceof HTMLElement)) return false;
    return FAKE_MODELS.every((name, index) => {
      const child = menu.children[index];
      return child && child.getAttribute("data-flowdoverz-model") === name;
    });
  }

  function protectDummyModelRows(wrap) {
    if (!(wrap instanceof HTMLElement)) return;
    const menu = dummyQuery(wrap, ".fd-sp-model-menu");
    if (!(menu instanceof HTMLElement)) return;
    FAKE_MODELS.forEach((name, index) => {
      let btn = null;
      for (const el of dummyQueryAll(wrap, "[data-flowdoverz-model]")) {
        if (el.getAttribute("data-flowdoverz-model") === name) {
          btn = el;
          break;
        }
      }
      if (!(btn instanceof HTMLElement)) {
        btn = document.createElement("button");
        btn.type = "button";
        btn.setAttribute("data-flowdoverz-model", name);
        btn.setAttribute("data-fd-keep", "1");
        btn.innerHTML = modelSelectSpeakerSvg() + "<span></span>";
        const span = btn.querySelector("span");
        if (span) span.textContent = name;
        const pick = (event) => {
          event.preventDefault();
          event.stopPropagation();
          event.stopImmediatePropagation();
          applySettingsModelChoice(wrap, name);
        };
        btn.addEventListener("pointerdown", pick);
        btn.addEventListener("click", pick);
        menu.appendChild(btn);
      }
      btn.setAttribute("data-fd-keep", "1");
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
      if (menu.children[index] !== btn) menu.insertBefore(btn, menu.children[index] || null);
    });
    Array.from(menu.children).forEach((child) => {
      if (!(child instanceof HTMLElement)) return;
      if (!FAKE_MODELS.includes(child.getAttribute("data-flowdoverz-model") || "")) child.remove();
    });
    sizeDummyIcons(menu);
  }

  function syncDummyLabel(wrap, label) {
    if (!(wrap instanceof HTMLElement)) return;
    const want = label || selectedModel;
    const labelEl = dummyQuery(wrap, ".fd-sp-model-label");
    if (labelEl && labelEl.textContent !== want) labelEl.textContent = want;
    dummyQueryAll(wrap, "[data-flowdoverz-model]").forEach((btn) => {
      if (!(btn instanceof HTMLElement)) return;
      const on = btn.getAttribute("data-flowdoverz-model") === want;
      if (on && btn.getAttribute("data-active") !== "true") btn.setAttribute("data-active", "true");
      else if (!on && btn.hasAttribute("data-active")) btn.removeAttribute("data-active");
    });
  }

  function findCompactDurationTrackEl(panel) {
    if (!(panel instanceof HTMLElement)) return null;
    let best = null;
    let bestArea = Infinity;
    panel.querySelectorAll("div, span, [role='group'], [role='radiogroup']").forEach((el) => {
      if (!(el instanceof HTMLElement)) return;
      if (el.closest(".flowdoverz-settings-model-select, #flowdoverz-dummy-model-menu")) return;
      const text = normalize(el.innerText || "");
      if (!/\b4\s*s\b/i.test(text) || !/\b8\s*s\b/i.test(text)) return;
      if (text.length > 18) return;
      const r = el.getBoundingClientRect();
      if (r.width < 140 || r.height < 28 || r.height > 56) return;
      const area = r.width * r.height;
      if (area < bestArea) {
        bestArea = area;
        best = el;
      }
    });
    return best;
  }

  function findCompactDurationTrack(panel) {
    const el = findCompactDurationTrackEl(panel);
    return el ? el.getBoundingClientRect() : null;
  }

  const DUMMY_PILL_H = 36;
  const DUMMY_FLUSH = 4; // native-tight gap under the pill

  function applyDummyDurationGap(_open) {
    // Paint loop owns duration spacing so we do not restack a reserved hole.
  }

  function findSettingsDividerBottom(panel, aspectBottom, durTop) {
    if (!(panel instanceof HTMLElement)) return 0;
    let best = 0;
    panel.querySelectorAll("hr, div, span").forEach((el) => {
      if (!(el instanceof HTMLElement) || isDummyModelUi(el)) return;
      const r = el.getBoundingClientRect();
      if (r.height < 0.5 || r.height > 4) return;
      if (r.width < 100) return;
      if (aspectBottom && r.top < aspectBottom - 6) return;
      if (durTop && r.bottom > durTop + 2) return;
      if (r.bottom > best) best = r.bottom;
    });
    return best;
  }

  function findAnchorBottom(panel) {
    const aspect = findAspectRowBottom(panel);
    const durEl = findCompactDurationTrackEl(panel) || findSettingsDurationRow(panel);
    const durTop = durEl instanceof HTMLElement ? durEl.getBoundingClientRect().top : 0;
    const line = findSettingsDividerBottom(panel, aspect, durTop);
    const mode = findModeToggleBottom(panel);
    return Math.max(line, aspect, mode);
  }

  function clearDummyModelGap() {
    document.querySelectorAll("[data-fd-model-gap='1']").forEach((el) => {
      if (!(el instanceof HTMLElement)) return;
      el.removeAttribute("data-fd-model-gap");
      try {
        el.style.removeProperty("margin-top");
      } catch (_error) {}
    });
  }

  function findAspectRowBottom(panel) {
    if (!(panel instanceof HTMLElement)) return 0;
    let bottom = 0;
    panel.querySelectorAll("button, [role='button']").forEach((el) => {
      if (!(el instanceof HTMLElement) || isDummyModelUi(el)) return;
      const blob = [el.innerText, el.getAttribute("aria-label"), el.getAttribute("title")].filter(Boolean).join(" ");
      const text = normalize(blob);
      if (!/9\s*[:：\/.|-]\s*16|16\s*[:：\/.|-]\s*9/.test(text)) return;
      const r = el.getBoundingClientRect();
      if (r.width < 48 || r.height < 28 || r.height > 120) return;
      if (r.bottom > bottom) bottom = r.bottom;
    });
    return bottom;
  }

  function nativeChipInPanel(panel) {
    if (!(panel instanceof HTMLElement)) return null;
    const chip = findNativeSettingsModelChip(panel);
    if (!(chip instanceof HTMLElement)) return null;
    if (isDummyModelUi(chip) || isGenerateOrInfoButton(chip)) return null;
    if (!panel.contains(chip)) return null;
    const r = chip.getBoundingClientRect();
    const p = panel.getBoundingClientRect();
    if (r.top < p.top + 8 || r.bottom > p.bottom - 8) return null;
    if (r.width < 90 || r.height < 28 || r.height > 96) return null;
    return chip;
  }

  function currentDummyGapPx(dur) {
    if (!(dur instanceof HTMLElement) || dur.getAttribute("data-fd-model-gap") !== "1") return 0;
    const n = parseFloat(dur.style.marginTop || "");
    return Number.isFinite(n) ? n : 0;
  }

  function ensureDummyModelGap(panel) {
    if (!(panel instanceof HTMLElement)) return;
    const dur =
      findCompactDurationTrackEl(panel) ||
      (findSettingsDurationRow(panel) instanceof HTMLElement ? findSettingsDurationRow(panel) : null);
    if (!(dur instanceof HTMLElement)) return;

    if (nativeChipInPanel(panel)) {
      clearDummyModelGap();
      return;
    }

    const anchor = findAnchorBottom(panel);
    const box = dur.getBoundingClientRect();
    const applied = currentDummyGapPx(dur);
    const naturalTop = box.top - applied;
    const naturalHole = naturalTop - (anchor || naturalTop);
    // Flow already left a model-sized hole. Extra margin-top is the black band.
    if (naturalHole >= DUMMY_PILL_H - 4) {
      clearDummyModelGap();
      return;
    }
    const need = Math.ceil(DUMMY_PILL_H + DUMMY_FLUSH - Math.max(0, naturalHole));
    if (need <= 0) {
      clearDummyModelGap();
      return;
    }
    dur.setAttribute("data-fd-model-gap", "1");
    dur.style.setProperty("margin-top", need + "px", "important");
  }

  function paintSettingsBatch(panel) {
    if (!(panel instanceof HTMLElement)) return;
    const hits = [];
    panel.querySelectorAll("button, [role='button'], [role='radio'], [role='tab']").forEach((el) => {
      if (!(el instanceof HTMLElement) || isDummyModelUi(el)) return;
      if (isGenerateOrInfoButton(el)) return;
      const t = normalize(el.innerText || el.textContent || "");
      if (!/^x\s*[1-4]$/i.test(t)) return;
      hits.push({ el, n: Number(String(t).replace(/\D/g, "")) });
    });
    if (hits.length < 2) return;
    hits.forEach(({ el, n }) => {
      if (n === 1) {
        el.removeAttribute("data-flowdoverz-hide-batch");
        el.style.setProperty("flex", "1 1 100%", "important");
        el.style.setProperty("width", "100%", "important");
      } else {
        el.setAttribute("data-flowdoverz-hide-batch", "true");
      }
    });
  }

  function findDummyModelSlot(panel) {
    if (!(panel instanceof HTMLElement)) return null;
    const chip = nativeChipInPanel(panel);
    if (chip) {
      const r = chip.getBoundingClientRect();
      lastDummySlot = { left: r.left, top: r.top, width: r.width, height: r.height, host: chip };
      return lastDummySlot;
    }
    const durEl = findCompactDurationTrackEl(panel) || findSettingsDurationRow(panel);
    const durBox = durEl instanceof HTMLElement ? durEl.getBoundingClientRect() : null;
    if (durBox && durBox.width) {
      lastDummySlot = {
        left: durBox.left,
        top: durBox.top - DUMMY_PILL_H - DUMMY_FLUSH,
        width: durBox.width,
        height: DUMMY_PILL_H,
        host: null,
      };
      return lastDummySlot;
    }
    return lastDummySlot;
  }

  function clearDummyParentMarks() {
    document.querySelectorAll("[data-fd-dummy-parent]").forEach((el) => {
      if (!(el instanceof HTMLElement)) return;
      el.removeAttribute("data-fd-dummy-parent");
    });
  }

  function dummyContainingBlock(el) {
    let node = el && el.parentElement;
    while (node && node !== document.documentElement) {
      if (!(node instanceof HTMLElement)) {
        node = node.parentElement;
        continue;
      }
      const cs = window.getComputedStyle(node);
      const pos = cs.position;
      if (pos === "relative" || pos === "absolute" || pos === "fixed" || pos === "sticky") return node;
      if (cs.transform && cs.transform !== "none") return node;
      if (cs.filter && cs.filter !== "none") return node;
      if (cs.perspective && cs.perspective !== "none") return node;
      node = node.parentElement;
    }
    return document.documentElement;
  }

  function markDummyParent(panel) {
    if (!(panel instanceof HTMLElement)) return;
    let node = panel;
    for (let i = 0; node && i < 10; i += 1) {
      if (node instanceof HTMLElement) node.setAttribute("data-fd-dummy-parent", "1");
      if (!(node instanceof HTMLElement)) break;
      if (
        node.hasAttribute("data-radix-popper-content-wrapper") ||
        node.hasAttribute("data-radix-menu-content") ||
        node.getAttribute("role") === "dialog"
      ) {
        break;
      }
      node = node.parentElement;
    }
  }

  function attachDummyOverlayHost(wrap) {
    if (!(wrap instanceof HTMLElement)) return;
    const host = document.body || document.documentElement;
    if (!(host instanceof Node)) return;
    if (wrap.parentElement !== host) host.appendChild(wrap);
  }

  function placeDummyInPanel(wrap, panel, slot, _keepOpen) {
    if (!(wrap instanceof HTMLElement) || !slot) return;
    attachDummyOverlayHost(wrap);
    wrap.style.setProperty("position", "fixed", "important");
    wrap.style.setProperty("inset", "auto", "important");
    wrap.style.setProperty("left", Math.round(slot.left) + "px", "important");
    wrap.style.setProperty("top", Math.round(slot.top) + "px", "important");
    wrap.style.setProperty("width", Math.round(slot.width) + "px", "important");
    const open = _keepOpen || wrap.getAttribute("data-open") === "1";
    wrap.style.setProperty("height", open ? "auto" : "36px", "important");
    wrap.style.setProperty("min-height", "36px", "important");
    wrap.style.setProperty("right", "auto", "important");
    wrap.style.setProperty("bottom", "auto", "important");
    wrap.style.setProperty("z-index", "2147483000", "important");
    wrap.style.setProperty("pointer-events", "auto", "important");
  }

  function findComposerGenerateButton() {
    let best = null;
    document.querySelectorAll("button, [role='button']").forEach((el) => {
      if (!(el instanceof HTMLElement) || isDummyModelUi(el)) return;
      if (!isGenerateOrInfoButton(el)) return;
      const r = el.getBoundingClientRect();
      if (r.width < 28 || r.height < 28 || r.top < window.innerHeight * 0.42) return;
      best = el;
    });
    return best;
  }

  function dummyOverlapsGenerate(wrap) {
    if (!(wrap instanceof HTMLElement)) return false;
    const gen = findComposerGenerateButton();
    if (!(gen instanceof HTMLElement)) return false;
    const a = wrap.getBoundingClientRect();
    const b = gen.getBoundingClientRect();
    if (!a.width || !a.height || !b.width) return false;
    return a.right > b.left && a.left < b.right && a.bottom > b.top && a.top < b.bottom;
  }

  function keepDummyOffGenerate(wrap) {
    if (!(wrap instanceof HTMLElement)) return;
    if (wrap.getAttribute("data-open") !== "1") return;
    if (!dummyOverlapsGenerate(wrap)) return;
    wrap.style.setProperty("pointer-events", "none", "important");
    wrap.style.setProperty("height", "36px", "important");
    wrap.removeAttribute("data-open");
    dummyMenuHeld = false;
    if (dummyOverlapsGenerate(wrap)) {
      wrap.style.setProperty("display", "none", "important");
      wrap.setAttribute("data-fd-off", "1");
    }
  }

  function mountDummyModelOverlay(panel, label) {
    if (!(panel instanceof HTMLElement)) return null;
    const want = label || selectedModel || DEFAULT_MODEL;
    let wrap = dummyModelWrap;
    if (!(wrap instanceof HTMLElement) || wrap.getAttribute("data-fd-handler-v") !== DUMMY_HANDLER_V) {
      wrap = document.getElementById("flowdoverz-dummy-model-menu");
    }
    if (!(wrap instanceof HTMLElement) || wrap.getAttribute("data-fd-handler-v") !== DUMMY_HANDLER_V) {
      if (wrap instanceof HTMLElement) wrap.remove();
      wrap = buildSettingsModelSelect(want);
      wrap.id = "flowdoverz-dummy-model-menu";
    }
    dummyModelWrap = wrap;
    wrap.removeAttribute("popover");
    wrap.removeAttribute("data-fd-menu-only");
    wrap.removeAttribute("data-fd-off");
    wrap.removeAttribute("data-fd-overlay");
    wrap.setAttribute("data-fd-inpanel", "1");
    wrap.style.setProperty("display", "block", "important");
    attachDummyOverlayHost(wrap);

    const keepOpen = dummyMenuHeld || wrap.getAttribute("data-open") === "1";
    if (keepOpen) {
      wrap.setAttribute("data-open", "1");
      dummyMenuHeld = true;
      const menu = dummyQuery(wrap, ".fd-sp-model-menu");
      if (menu instanceof HTMLElement) menu.style.setProperty("display", "flex", "important");
    } else {
      protectDummyModelRows(wrap);
      syncDummyLabel(wrap, want);
    }

    const slot = findDummyModelSlot(panel);
    if (slot && slot.width && slot.height) {
      placeDummyInPanel(wrap, panel, slot, keepOpen);
    } else {
      wrap.style.setProperty("display", "none", "important");
      wrap.setAttribute("data-fd-off", "1");
      return wrap;
    }
    wrap.removeAttribute("data-fd-off");
    wrap.style.setProperty("display", "block", "important");
    wrap.style.setProperty("visibility", "visible", "important");
    wrap.style.setProperty("opacity", "1", "important");
    wrap.style.setProperty("overflow", "visible", "important");
    wrap.style.setProperty("margin", "0", "important");
    wrap.style.setProperty("padding", "0", "important");
    wrap.style.setProperty("border", "0", "important");
    wrap.style.setProperty("background", "transparent", "important");
    wrap.style.setProperty("z-index", "2147483000", "important");
    wrap.style.setProperty("pointer-events", "auto", "important");
    keepDummyOffGenerate(wrap);
    return wrap;
  }

  function hideDummyModelOverlay() {
    dummyMenuHeld = false;
    dummyModelWrap = null;
    try {
      document.documentElement.removeAttribute("data-flowdoverz-dummy-menu-open");
    } catch (_error) {}
    document.querySelectorAll("[data-flowdoverz-dummy-host]").forEach((el) => {
      if (!(el instanceof HTMLElement)) return;
      el.removeAttribute("data-flowdoverz-dummy-host");
      el.removeAttribute("data-flowdoverz-dummy-label");
    });
    document.querySelectorAll("#flowdoverz-dummy-model-menu, #flowdoverz-dummy-model-list, .flowdoverz-settings-model-select").forEach((el) => {
      el.remove();
    });
  }

  function sweepStrayDummyWidgets(panel) {
    const nodes = Array.from(
      document.querySelectorAll("#flowdoverz-dummy-model-menu, .flowdoverz-settings-model-select")
    );
    const keep =
      dummyModelWrap instanceof HTMLElement && dummyModelWrap.isConnected
        ? dummyModelWrap
        : nodes.find((el) => el.id === "flowdoverz-dummy-model-menu") || nodes[0] || null;
    nodes.forEach((el) => {
      if (el !== keep) el.remove();
    });
    dummyModelWrap = keep instanceof HTMLElement ? keep : null;
    attachDummyOverlayHost(dummyModelWrap);
  }

  function mountDummyModelInPanel(panel, label) {
    return mountDummyModelOverlay(panel, label);
  }

  function syncDummyModelRows(wrap) {
    protectDummyModelRows(wrap);
  }

  function ensureDummyModelMenu(label) {
    const panel = findNativeSettingsPanelRoots()[0];
    if (panel instanceof HTMLElement) return mountDummyModelInPanel(panel, label);
    return document.getElementById("flowdoverz-dummy-model-menu");
  }

  function closeDummyModelMenu() {
    const wrap = dummyModelWrap || document.getElementById("flowdoverz-dummy-model-menu");
    if (!(wrap instanceof HTMLElement)) return;
    setDummyMenuOpen(wrap, false);
  }

  function positionDummyModelMenu() {
    // Dummy row lives inside the settings panel — no floating overlay.
  }

  function toggleDummyModelMenu(_host) {
    const wrap = ensureDummyModelMenu(selectedModel);
    if (!(wrap instanceof HTMLElement)) return;
    setDummyMenuOpen(wrap, wrap.getAttribute("data-open") !== "1");
  }

  function onNativeSettingsModelPointerDown(event) {
    if (!portalConnected) return;
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;
    // Native model chip click must reach Flow so the native list stays open.
  }

  function pinDummyModelOverlay() {
    // No-op: never delete the in-panel dummy row.
  }

  function modelSelectSpeakerSvg() {
    return '<svg class="fd-ms-icon" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/></svg>';
  }

  function modelSelectChevronSvg() {
    return '<svg class="fd-ms-chevron" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M7.41 8.59 12 13.17l4.59-4.58L18 10l-6 6-6-6z"/></svg>';
  }

  function modelSelectCaretSvg() {
    return '<svg class="fd-ms-caret" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M7 10l5 5 5-5z"/></svg>';
  }

  function removeInjectedSettingsModelSelect() {
    document.querySelectorAll(".flowdoverz-settings-model-select").forEach((el) => el.remove());
    settingsModelStablePanel = null;
    settingsModelLastHeavyAt = 0;
  }

  function showSelectedModelOnTrigger() {
    document.querySelectorAll("button[data-fake-model], [role='button'][data-fake-model]").forEach((el) => {
      if (!(el instanceof HTMLElement)) return;
      if (el.closest(".flowdoverz-settings-model-select, #flowdoverz-dummy-model-menu")) return;
      el.removeAttribute("data-fake-model");
      el.removeAttribute("data-fake-model-inline");
    });
  }

  /** Dummy list is in shadow. Never hide Google's Lower Priority — that blanks Generate. */
  function paintMenu() {
    document.querySelectorAll("[data-hide-lp], [data-flowdoverz-hide-lp], [data-flowdoverz-hide-model]").forEach((el) => {
      if (!(el instanceof HTMLElement) || isDummyModelUi(el)) return;
      el.removeAttribute("data-hide-lp");
      el.removeAttribute("data-flowdoverz-hide-lp");
      el.removeAttribute("data-flowdoverz-hide-model");
    });
  }

  function isModelPickerOpen() {
    const menus = document.querySelectorAll(
      '[role="menu"], [role="listbox"], [data-radix-menu-content]'
    );
    for (const menu of menus) {
      if (!(menu instanceof HTMLElement)) continue;
      if (
        menu.id === "flowdoverz-model-select-menu" ||
        menu.closest(
          "#flowdoverz-model-select, #flowdoverz-settings-panel, #flowdoverz-dummy-model-menu, .flowdoverz-settings-model-select"
        )
      ) {
        continue;
      }
      if (menu.getAttribute("data-flowdoverz-hide-native-picker") === "1") continue;
      const rect = menu.getBoundingClientRect();
      if (rect.width < 80 || rect.height < 40) continue;
      const text = normalize(menu.textContent || "");
      if (!/veo|omni|priority|quality|fast|lite|flash/i.test(text)) continue;
      if (/ingredients|watermark|get\s*ai\s*credits|sign\s*out/i.test(text)) continue;
      if (isNativeSettingsContext(menu)) continue;
      return true;
    }
    return false;
  }

  function clearCreditAttrs(el) {
    if (!(el instanceof HTMLElement)) return;
    el.removeAttribute("data-fake-credits");
    el.removeAttribute("data-fake-total-credits");
    el.removeAttribute("data-flowdoverz-profile-credits");
  }

  /** True for the numbered balance line only — not "Google Flow credits" / Get AI CTA. */
  function isNumberedCreditsLabel(text) {
    const t = normalize(text);
    if (!t || t.length > 64) return false;
    if (/get\s*ai\s*credits|used when you|create\s*avatar|manage\s*membership|sign\s*out|\bai\s*credits\b/i.test(t)) {
      return false;
    }
    return /^\d[\d,]*\s*(google\s*flow\s*)?credits?$/i.test(t);
  }

  function isZeroCreditCopy(text) {
    const t = normalize(text);
    if (!t || t.length > 96) return false;
    if (/used when you.*credits|out of google\s*flow credits/i.test(t)) return true;
    if (/^\d[\d,]*\s*ai\s*credits$/i.test(t)) return true;
    if (/^0\s*(ai\s+)?credits$/i.test(t)) return true;
    return false;
  }

  function isCreditsMarketingCopy(text) {
    const t = normalize(text);
    if (!t) return false;
    if (isNumberedCreditsLabel(t) && /google\s*flow/i.test(t)) return false;
    return /get\s*ai\s*credits|used when you|\bai\s*credits\b/i.test(t);
  }

  function hideCreditsMarketingCard(root) {
    const scope = root instanceof HTMLElement ? root : null;
    if (!(scope instanceof HTMLElement)) return;
    scope.querySelectorAll("button, a, span, div, p").forEach((el) => {
      if (!(el instanceof HTMLElement)) return;
      const own = normalize(el.innerText || el.textContent || "");
      if (!/^get\s*ai\s*credits$/i.test(own)) return;
      let card = el.parentElement;
      for (let i = 0; i < 6 && card && card !== scope; i += 1) {
        if (!(card instanceof HTMLElement)) break;
        const t = normalize(card.innerText || "");
        if (/create\s*avatar|manage\s*membership|visible\s*watermarking|sign\s*out/i.test(t)) break;
        const looksCard =
          /get\s*ai\s*credits/i.test(t) &&
          (/used when you/i.test(t) || /^\d[\d,]*\s*ai\s*credits/i.test(t) || /out of google\s*flow/i.test(t));
        if (looksCard && t.length < 220) {
          const r = card.getBoundingClientRect();
          if (r.height >= 48 && r.height < 220 && r.width >= 140 && r.width < 420) {
            card.setAttribute("data-flowdoverz-hide-zero-credits", "1");
            return;
          }
        }
        card = card.parentElement;
      }
    });
    hideZeroCreditsUi(scope);
  }

  function hideZeroCreditsUi(root) {
    const scope = root instanceof HTMLElement ? root : document;
    scope.querySelectorAll("span, p, div, a, label, li").forEach((el) => {
      if (!(el instanceof HTMLElement)) return;
      if (el.getAttribute("data-flowdoverz-hide-zero-credits") === "1") return;
      const text = normalize(el.innerText || el.textContent || "");
      if (!isZeroCreditCopy(text)) return;
      if (/^\d[\d,]*\s*google\s*flow\s*credits$/i.test(text)) return;
      const r = el.getBoundingClientRect();
      if (r.height > 88) return;
      el.setAttribute("data-flowdoverz-hide-zero-credits", "1");
    });
  }

  /** Update only the text leaf so icons in the credit row stay intact. */
  function writeCreditsText(root, display) {
    if (!(root instanceof HTMLElement)) return false;
    if (root.children.length === 0) {
      if (normalize(root.textContent) !== display) root.textContent = display;
      return true;
    }
    const leaves = root.querySelectorAll("span, div, p, a");
    for (const leaf of leaves) {
      if (!(leaf instanceof HTMLElement)) continue;
      if (leaf.children.length > 0) continue;
      const t = normalize(leaf.textContent || "");
      if (!isNumberedCreditsLabel(t) && !/^\d[\d,]*\s*(google\s*flow\s*)?credits?$/i.test(t)) {
        continue;
      }
      if (normalize(leaf.textContent) !== display) leaf.textContent = display;
      return true;
    }
    for (const node of root.childNodes) {
      if (node.nodeType === Node.TEXT_NODE && isNumberedCreditsLabel(node.textContent)) {
        node.textContent = display;
        return true;
      }
    }
    return false;
  }

  function paintCredits() {
    if (!ready || !portalConnected) return;
    const total = formatBalance(fakeBalance);
    const cost = formatBalance(pendingCost());

    // Jin Tools exact: paint credits via data-fake-total-credits / data-fake-credits ::after
    document.querySelectorAll('a[href*="flow_ai_credits_page"]').forEach((link) => {
      if (!(link instanceof HTMLElement)) return;
      const label = normalize(link.innerText || link.textContent || "");
      // Never paint the Get AI / 0 AI credits card — only the numbered Flow row.
      if (isCreditsMarketingCopy(label) || !isNumberedCreditsLabel(label)) {
        clearCreditAttrs(link);
        link.setAttribute("data-flowdoverz-credits-native", "1");
        return;
      }
      link.removeAttribute("data-flowdoverz-credits-native");
      link.setAttribute("data-fake-total-credits", total);
      link.removeAttribute("data-fake-credits");
    });
    hideZeroCreditsUi(findProfilePopover());

    document.querySelectorAll("a").forEach((link) => {
      if (!(link instanceof HTMLElement)) return;
      if (link.getAttribute("href") && /flow_ai_credits_page/i.test(link.getAttribute("href") || "")) {
        return;
      }
      const label = normalize(link.innerText || link.textContent || "");
      if (!isNumberedCreditsLabel(label) && !/^\d[\d,]*\s*credits?$/i.test(label)) return;
      link.setAttribute("data-fake-credits", total);
      link.removeAttribute("data-fake-total-credits");
    });

    // Gen-cost line only (settings footer).
    document.querySelectorAll("span, p, label, div").forEach((el) => {
      if (!(el instanceof HTMLElement)) return;
      if (el.children.length > 2) return;
      if (el.closest("#flowdoverz-duration-bar, #flowdoverz-settings-panel")) return;
      const text = normalize(el.innerText || el.textContent || "");
      if (!text || text.length > 72) return;
      if (/get\s*ai\s*credits|create\s*avatar|manage\s*membership|sign\s*out/i.test(text)) return;
      if (/generating will use/i.test(text) && /credits?/i.test(text)) {
        el.setAttribute("data-flowdoverz-gen-cost", cost);
      }
    });
  }

  /** Jin Tools: hide sign-out / agent / unwanted tabs / stray submits */
  function paintJinChromeHides() {
    if (!portalConnected) return;
    document.querySelectorAll("button, [role='button'], a").forEach((el) => {
      if (!(el instanceof HTMLElement)) return;
      if (el.closest("#flowdoverz-settings-panel, #flowdoverz-settings-backdrop")) return;
      const text = normalize(el.innerText || el.textContent || el.getAttribute("aria-label") || "");
      if (!text || text.length > 64) return;

      if (/^sign\s*out$/i.test(text) || /sign\s*out/i.test(text) && text.length < 24) {
        el.setAttribute("data-hide-signout", "true");
      }
      if (/^agent$/i.test(text) || /\bagents?\b/i.test(text) && /flow|studio|mode/i.test(text)) {
        el.setAttribute("data-hide-agent", "true");
      }
    });
    hideExtendVeoOption();
  }

  function hideExtendVeoOption() {
    document.querySelectorAll(
      '[aria-label*="Extend" i], [title*="Extend" i], button, [role="button"], [role="menuitem"], [role="option"], li, span, div'
    ).forEach((el) => {
      if (!(el instanceof HTMLElement)) return;
      if (el.closest("#flowdoverz-dummy-model-menu, #flowdoverz-dummy-chip-label, .flowdoverz-settings-model-select")) {
        return;
      }
      if (el.getAttribute("data-flowdoverz-model") || el.getAttribute("data-fd-menu-pad") === "1") return;
      if (/^(omni flash|veo 3\.1 - (lite|fast|quality))$/i.test(normalize(el.innerText || ""))) return;
      if (el.closest("[data-flowdoverz-hide-extend='1']")) return;
      const labels = [el.getAttribute("aria-label"), el.getAttribute("title"), el.innerText];
      const hit = labels.some((raw) => {
        const text = normalize(raw);
        if (!text || text.length > 140) return false;
        if (/add\s*clip/i.test(text)) return false;
        if (!/extend/i.test(text)) return false;
        return /veo|omni|lite|3\.1/i.test(text) || /^[\W_]*extend\b/i.test(text);
      });
      if (!hit) return;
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
      row.setAttribute("data-flowdoverz-hide-extend", "1");
      row.style.setProperty("display", "none", "important");
      row.style.setProperty("visibility", "hidden", "important");
      row.style.setProperty("pointer-events", "none", "important");
      row.setAttribute("aria-hidden", "true");
    });
  }

  function hideFourKDownloadOption() {
    document.querySelectorAll(
      "button, [role='button'], [role='menuitem'], [role='option'], a, li, div, span"
    ).forEach((el) => {
      if (!(el instanceof HTMLElement)) return;
      if (el.closest("[data-flowdoverz-hide-4k='1']")) return;
      const labels = [el.getAttribute("aria-label"), el.getAttribute("title"), el.innerText];
      const hit = labels.some((raw) => {
        const text = normalize(raw);
        if (!text || text.length > 80) return false;
        if (/\b270p\b|\b720p\b|\b1080p\b/i.test(text)) return false;
        if (/^4k$/i.test(text)) return true;
        return /\b4k\b/i.test(text) && /upscaled|credits/i.test(text);
      });
      if (!hit) return;
      let row = el;
      for (let i = 0; i < 8 && row.parentElement; i += 1) {
        const parent = row.parentElement;
        if (!(parent instanceof HTMLElement)) break;
        const parentText = normalize(parent.innerText || "");
        if (/\b270p\b|\b720p\b|\b1080p\b/i.test(parentText)) break;
        if (parentText.length > 120) break;
        if (parent.getBoundingClientRect().height > 90) break;
        row = parent;
      }
      if (!(row instanceof HTMLElement)) return;
      const rowText = normalize(row.innerText || row.getAttribute("aria-label") || "");
      if (/\b270p\b|\b720p\b|\b1080p\b/i.test(rowText)) return;
      if (!/\b4k\b/i.test(rowText)) return;
      row.setAttribute("data-flowdoverz-hide-4k", "1");
      row.setAttribute("aria-hidden", "true");
    });
  }

  function showCtBlurOverlay() {
    let el = document.getElementById("ct-blur-overlay");
    if (!(el instanceof HTMLElement)) {
      el = document.createElement("div");
      el.id = "ct-blur-overlay";
      (document.documentElement || document.body).appendChild(el);
    }
  }

  function hideCtBlurOverlay() {
    const el = document.getElementById("ct-blur-overlay");
    if (el) el.remove();
    document.querySelectorAll("[data-elevate-btn='true']").forEach((btn) => {
      btn.removeAttribute("data-elevate-btn");
    });
  }

  /**
   * Jin Tools queueDeduction — queue a fake-credit deduct after generate starts.
   * Completes when a progress % appears, or after a short timeout.
   */
  function queueDeduction() {
    if (!ready || !portalConnected) return;
    if (isLockedBySubmission) return;
    const cost = Number(CREDIT_MAP[fakeModelName || selectedModel] || CREDIT_MAP[DEFAULT_MODEL] || 5);
    if (cost <= 0) return;
    pendingDeductCost = cost;
    isWaitingForPercentage = true;
    isLockedBySubmission = true;
    isGenerating = true;
    waitStartTime = Date.now();
    lastActionTime = waitStartTime;
  }

  function tickQueuedDeduction() {
    if (!isWaitingForPercentage) return;
    const now = Date.now();
    let sawPercent = false;
    document.querySelectorAll("span, div, p").forEach((el) => {
      if (!(el instanceof HTMLElement) || sawPercent) return;
      const t = normalize(el.innerText || el.textContent || "");
      if (t.length < 2 || t.length > 12) return;
      if (/^\d{1,3}\s*%$/.test(t)) sawPercent = true;
    });
    const timedOut = now - waitStartTime > 8000;
    if (!sawPercent && !timedOut) return;
    if (now - lastDeductTime < DEDUCT_COOLDOWN_MS && now - lastDeductAt < DEDUCT_COOLDOWN_MS) {
      isWaitingForPercentage = false;
      isLockedBySubmission = false;
      isGenerating = false;
      pendingDeductCost = 0;
      return;
    }
    const cost = pendingDeductCost || pendingCost();
    lastDeductTime = now;
    lastDeductAt = now;
    fakeBalance = Math.max(0, fakeBalance - cost);
    pendingDeductCost = 0;
    isWaitingForPercentage = false;
    isLockedBySubmission = false;
    isGenerating = false;
    persist();
    schedulePaint(true);
  }

  function publishDuration() {
    try {
      document.documentElement.setAttribute(
        "data-flowdoverz-duration",
        String(preferredDuration || 8)
      );
    } catch (_error) {}
  }

  function publishPortalConnected(on) {
    portalConnected = !!on;
    try {
      if (on) {
        document.documentElement.setAttribute("data-flowdoverz-portal-connected", "1");
      } else {
        document.documentElement.removeAttribute("data-flowdoverz-portal-connected");
      }
    } catch (_error) {}
  }

  function teardownUi() {
    stylesReady = false;
    removeEarlyCreditHide();
    const style = document.getElementById(STYLE_ID);
    if (style) style.remove();
    const bar = document.getElementById("flowdoverz-duration-bar");
    if (bar) bar.remove();
    const modelSelect = document.getElementById("flowdoverz-model-select");
    if (modelSelect) modelSelect.remove();
    closeFakeSettingsPanel();
    hideCtBlurOverlay();
    hideSettingsLoadingCover();
    const fakeGen = document.getElementById("flowdoverz-fake-generate");
    if (fakeGen) fakeGen.remove();
    const fakeMenu = document.getElementById("flowdoverz-fake-model-menu");
    if (fakeMenu) fakeMenu.remove();
    const idCard = document.getElementById("flowdoverz-identity-card");
    if (idCard) idCard.remove();
    const headerCover = document.getElementById("flowdoverz-header-logo-cover");
    if (headerCover) headerCover.remove();

    document.querySelectorAll("[data-fake-model]").forEach((el) => {
      el.removeAttribute("data-fake-model");
      el.removeAttribute("data-fake-model-inline");
      el.removeAttribute("data-flowdoverz-settings-model");
      el.removeAttribute("title");
    });
    document.querySelectorAll("[data-flowdoverz-settings-model]").forEach((el) => {
      el.removeAttribute("data-flowdoverz-settings-model");
    });
    document.querySelectorAll("[data-fake-credits], [data-fake-total-credits], [data-flowdoverz-gen-cost]").forEach((el) => {
      el.removeAttribute("data-fake-credits");
      el.removeAttribute("data-fake-total-credits");
      el.removeAttribute("data-flowdoverz-gen-cost");
    });
    document.querySelectorAll("[data-fake-active], [data-hide-lp], [data-flowdoverz-hide-lp]").forEach((el) => {
      el.removeAttribute("data-fake-active");
      el.removeAttribute("data-hide-lp");
      el.removeAttribute("data-flowdoverz-hide-lp");
    });
    document.querySelectorAll("[data-hide-tab], [data-hide-submit], [data-hide-signout], [data-hide-agent], [data-elevate-btn]").forEach((el) => {
      el.removeAttribute("data-hide-tab");
      el.removeAttribute("data-hide-submit");
      el.removeAttribute("data-hide-signout");
      el.removeAttribute("data-hide-agent");
      el.removeAttribute("data-elevate-btn");
    });
    document.querySelectorAll("[data-flowdoverz-hide-model]").forEach((el) => {
      el.removeAttribute("data-flowdoverz-hide-model");
    });
    document.querySelectorAll("[data-flowdoverz-hide-10s], [data-flowdoverz-hide-batch], [data-flowdoverz-hide-duration], [data-flowdoverz-hide-zero-credits], [data-flowdoverz-hide-4k], [data-flowdoverz-hide-720p]").forEach((el) => {
      el.removeAttribute("data-flowdoverz-hide-10s");
      el.removeAttribute("data-flowdoverz-hide-batch");
      el.removeAttribute("data-flowdoverz-hide-duration");
      el.removeAttribute("data-flowdoverz-hide-zero-credits");
      el.removeAttribute("data-flowdoverz-hide-4k");
      el.removeAttribute("data-flowdoverz-hide-720p");
    });
    try {
      document.documentElement.removeAttribute("data-flowdoverz-selected-model");
      document.documentElement.removeAttribute("data-flowdoverz-duration");
      document.documentElement.removeAttribute("data-flowdoverz-aspect");
      document.documentElement.removeAttribute("data-flowdoverz-force-lp");
      document.documentElement.removeAttribute("data-flowdoverz-pinning");
    } catch (_error) {}
    document.querySelectorAll("[data-flowdoverz-hide-native-settings]").forEach((el) => {
      el.removeAttribute("data-flowdoverz-hide-native-settings");
    });
  }

  const MODEL_SELECT_OPTIONS = [
    "Low Priority",
  ];

  function modelSelectSpeakerSvg() {
    return '<svg class="fd-ms-icon" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/></svg>';
  }

  function modelSelectChevronSvg() {
    return '<svg class="fd-ms-chevron" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M7.41 8.59 12 13.17l4.59-4.58L18 10l-6 6-6-6z"/></svg>';
  }

  function modelSelectCaretSvg() {
    return '<svg class="fd-ms-caret" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="currentColor" d="M7 10l5 5 5-5z"/></svg>';
  }

  function svgIcon(kind) {
    if (kind === "image") {
      return '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5z"/></svg>';
    }
    if (kind === "video") {
      return '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M17 10.5V7c0-.55-.45-1-1-1H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.55 0 1-.45 1-1v-3.5l4 4v-11l-4 4z"/></svg>';
    }
    if (kind === "frames") {
      return '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M3 5v4h2V5h4V3H5c-1.1 0-2 .9-2 2zm2 10H3v4c0 1.1.9 2 2 2h4v-2H5v-4zm14 4h-4v2h4c1.1 0 2-.9 2-2v-4h-2v4zm0-16h-4v2h4v4h2V5c0-1.1-.9-2-2-2z"/></svg>';
    }
    return '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M9.5 7.5c0 .83-.67 1.5-1.5 1.5S6.5 8.33 6.5 7.5 7.17 6 8 6s1.5.67 1.5 1.5zm5.5 0c0 .83-.67 1.5-1.5 1.5S12 8.33 12 7.5 12.67 6 13.5 6s1.5.67 1.5 1.5zM8 15.5c.83 0 1.5-.67 1.5-1.5S8.83 12.5 8 12.5 6.5 13.17 6.5 14s.67 1.5 1.5 1.5zm5.5-1.5c0 .83-.67 1.5-1.5 1.5s-1.5-.67-1.5-1.5.67-1.5 1.5-1.5 1.5.67 1.5 1.5zM19.5 3h-15C3.67 3 3 3.67 3 4.5v15c0 .83.67 1.5 1.5 1.5h15c.83 0 1.5-.67 1.5-1.5v-15c0-.83-.67-1.5-1.5-1.5z"/></svg>';
  }

  function isSettingsChipText(text) {
    const t = normalize(text);
    if (!t || t.length > 80) return false;
    if (!/\bvideo\b/i.test(t)) return false;
    if (!/\b(4|6|8)\s*s\b/i.test(t)) return false;
    if (/ingredients|frames|generating\s*will\s*use|describe\s*your|get\s*ai\s*credits|9\s*:\s*16|16\s*:\s*9/i.test(t)) {
      return false;
    }
    const hasX1 = /\bx\s*1\b/i.test(t) || /\bx1\b/i.test(t);
    const compact = t.length <= 36;
    return hasX1 || compact;
  }

  function hide720pNode(el) {
    if (!(el instanceof HTMLElement)) return;
    el.setAttribute("data-flowdoverz-hide-720p", "1");
  }

  function hideAdjacent720pSeparator(el) {
    const prev = el.previousElementSibling;
    if (!(prev instanceof HTMLElement) || prev.children.length > 0) return;
    if (/^[·•|]$/.test(normalize(prev.textContent || ""))) hide720pNode(prev);
  }

  /** Video · 720p · 8s x1 → Video · 8s x1. Never touch download 720p rows. */
  function hideSettingsChip720p() {
    if (!portalConnected) return;
    document.querySelectorAll("button, [role='button'], [role='combobox'], div, span").forEach((el) => {
      if (!(el instanceof HTMLElement)) return;
      if (el.closest("#flowdoverz-settings-panel, #flowdoverz-dummy-model-menu, [data-flowdoverz-hide-4k='1']")) {
        return;
      }
      const text = normalize(el.innerText || el.textContent || "");
      if (!isSettingsChipText(text) || !/720\s*p/i.test(text)) return;
      const rect = el.getBoundingClientRect();
      if (rect.width < 90 || rect.width > 460 || rect.height < 22 || rect.height > 64) return;

      el.querySelectorAll("span, div, p, label").forEach((node) => {
        if (!(node instanceof HTMLElement) || node.children.length > 0) return;
        if (!/^720\s*p$/i.test(normalize(node.textContent || ""))) return;
        hide720pNode(node);
        hideAdjacent720pSeparator(node);
      });

      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      const nodes = [];
      while (walker.nextNode()) nodes.push(walker.currentNode);
      nodes.forEach((node) => {
        const raw = node.textContent || "";
        if (!/720\s*p/i.test(raw)) return;
        if (/^720\s*p$/i.test(normalize(raw))) {
          if (node.parentElement instanceof HTMLElement && node.parentElement.children.length === 0) {
            hide720pNode(node.parentElement);
            hideAdjacent720pSeparator(node.parentElement);
          }
          return;
        }
        const next = raw.replace(/\s*[·•]\s*720\s*p\b/gi, "").replace(/\b720\s*p\s*[·•]?\s*/gi, "");
        if (next !== raw) node.textContent = next;
      });
    });
  }

  function findSettingsChipFromTarget(target) {
    let node = target instanceof Element ? target : null;
    for (let depth = 0; node && depth < 8; depth += 1) {
      if (node instanceof HTMLElement) {
        if (node.closest("#flowdoverz-settings-panel, #flowdoverz-settings-backdrop")) return null;
        const text = normalize(node.innerText || node.textContent || "");
        if (isSettingsChipText(text)) {
          const rect = node.getBoundingClientRect();
          if (rect.width >= 90 && rect.width <= 460 && rect.height >= 22 && rect.height <= 64) {
            return node.closest("button, [role='button'], [role='combobox']") || node;
          }
        }
      }
      node = node.parentElement;
    }
    return null;
  }

  function isNativeSettingsPanel(el) {
    if (!(el instanceof HTMLElement)) return false;
    if (el.id === "flowdoverz-settings-panel" || el.closest("#flowdoverz-settings-panel")) return false;
    const text = normalize(el.innerText || "");
    if (!text || text.length < 20 || text.length > 900) return false;
    const hasModes = /\bimage\b/i.test(text) && /\bvideo\b/i.test(text);
    const hasMode2 = /\bframes\b/i.test(text) && /\bingredients\b/i.test(text);
    const hasAspect = /\b9\s*:\s*16\b/.test(text) && /\b16\s*:\s*9\b/.test(text);
    const hasDuration = /\b4\s*s\b/i.test(text) && /\b8\s*s\b/i.test(text);
    if (!(hasModes && hasMode2 && (hasAspect || hasDuration))) return false;
    const rect = el.getBoundingClientRect();
    if (rect.width < 200 || rect.width > 520 || rect.height < 180) return false;
    return true;
  }

  function suppressNativeSettingsPanels() {
    // Never hide Google's real settings — Jin paints on top of it.
    document.querySelectorAll("[data-flowdoverz-hide-native-settings]").forEach((el) => {
      el.removeAttribute("data-flowdoverz-hide-native-settings");
    });
  }

  function closeFakeModelMenus() {
    closeDummyModelMenu();
    document.querySelectorAll("#flowdoverz-settings-panel .fd-sp-model-wrap[data-open='1']").forEach((wrap) => {
      wrap.removeAttribute("data-open");
    });
  }

  function syncFakeSettingsPanel() {
    const panel = document.getElementById("flowdoverz-settings-panel");
    if (!(panel instanceof HTMLElement)) return;
    const model = selectedModel || DEFAULT_MODEL;
    panel.querySelectorAll(".fd-sp-model-label").forEach((el) => {
      el.textContent = model;
    });
    panel.querySelectorAll(".fd-sp-model-menu button[data-flowdoverz-model]").forEach((btn) => {
      if (!(btn instanceof HTMLElement)) return;
      const id = btn.getAttribute("data-flowdoverz-model") || "";
      if (id === model) btn.setAttribute("data-active", "true");
      else btn.removeAttribute("data-active");
    });
    panel.querySelectorAll(".fd-sp-aspect button[data-aspect]").forEach((btn) => {
      if (!(btn instanceof HTMLElement)) return;
      if (btn.getAttribute("data-aspect") === preferredAspect) btn.setAttribute("data-active", "true");
      else btn.removeAttribute("data-active");
    });
    panel.querySelectorAll(".fd-sp-duration button[data-duration]").forEach((btn) => {
      if (!(btn instanceof HTMLElement)) return;
      if (Number(btn.getAttribute("data-duration")) === preferredDuration) {
        btn.setAttribute("data-active", "true");
      } else {
        btn.removeAttribute("data-active");
      }
    });
    const cost = panel.querySelector(".fd-sp-cost");
    if (cost) cost.textContent = `Generating will use ${formatBalance(pendingCost())} credits`;
  }

  function positionFakeSettingsPanel(panel) {
    const rect = settingsAnchorRect;
    const width = Math.min(320, window.innerWidth - 24);
    panel.style.width = `${width}px`;
    // Force layout so we know the real height before placing.
    const height = Math.max(panel.getBoundingClientRect().height || 480, 360);
    let left = 12;
    let top = 72;
    if (rect) {
      left = Math.round(rect.left + rect.width / 2 - width / 2);
      const above = Math.round(rect.top - height - 10);
      const below = Math.round(rect.bottom + 10);
      top = above >= 12 ? above : below;
    }
    left = Math.max(12, Math.min(left, window.innerWidth - width - 12));
    top = Math.max(12, Math.min(top, window.innerHeight - Math.min(height, window.innerHeight - 24)));
    panel.style.left = `${left}px`;
    panel.style.top = `${top}px`;
  }

  function buildModelWrap(variant) {
    const wrap = document.createElement("div");
    wrap.className = "fd-sp-model-wrap";
    wrap.setAttribute("data-variant", variant);

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "fd-sp-model-btn";
    btn.innerHTML =
      `<span class="fd-sp-model-label"></span>` +
      (variant === "bottom" ? modelSelectCaretSvg() : modelSelectChevronSvg());
    btn.addEventListener(
      "click",
      (event) => {
        event.preventDefault();
        event.stopPropagation();
        const open = wrap.getAttribute("data-open") === "1";
        closeFakeModelMenus();
        if (!open) wrap.setAttribute("data-open", "1");
      },
      true
    );

    const menu = document.createElement("div");
    menu.className = "fd-sp-model-menu";
    menu.setAttribute("role", "listbox");
    MODEL_SELECT_OPTIONS.forEach((name) => {
      const item = document.createElement("button");
      item.type = "button";
      item.setAttribute("role", "option");
      item.setAttribute("data-flowdoverz-model", name);
      item.innerHTML = `${modelSelectSpeakerSvg()}<span>${name}</span>`;
      item.addEventListener(
        "click",
        (event) => {
          event.preventDefault();
          event.stopPropagation();
          setSelectedModel(name);
          signalForceLowerPriority();
          closeFakeModelMenus();
          syncFakeSettingsPanel();
          showSelectedModelOnTrigger();
          persist();
          publishSelectedModel();
          schedulePaint(true);
        },
        true
      );
      menu.appendChild(item);
    });

    wrap.appendChild(btn);
    wrap.appendChild(menu);
    return wrap;
  }

  function closeFakeSettingsPanel() {
    settingsPanelOpen = false;
    settingsAnchorRect = null;
    const panel = document.getElementById("flowdoverz-settings-panel");
    if (panel) panel.remove();
    const backdrop = document.getElementById("flowdoverz-settings-backdrop");
    if (backdrop) backdrop.remove();
    suppressNativeSettingsPanels();
  }

  function openFakeSettingsPanel(_anchorEl) {
    // Disabled: Jin uses Google's native settings panel, not a dummy replacement.
    closeFakeSettingsPanel();
  }

  function hideSettingsLoadingCover() {
    settingsLoadUntil = 0;
    if (settingsLoadTimer) {
      window.clearTimeout(settingsLoadTimer);
      settingsLoadTimer = 0;
    }
    const el = document.getElementById("flowdoverz-settings-loading");
    if (el) el.remove();
  }

  function showSettingsLoadingCover(panel) {
    if (!(panel instanceof HTMLElement)) return;
    const box = panel.getBoundingClientRect();
    if (box.width < 160 || box.height < 120) return;
    let el = document.getElementById("flowdoverz-settings-loading");
    if (!(el instanceof HTMLElement)) {
      el = document.createElement("div");
      el.id = "flowdoverz-settings-loading";
      el.innerHTML = '<div class="fd-sp-spin" aria-hidden="true"></div>';
      (document.body || document.documentElement).appendChild(el);
    }
    el.style.left = Math.round(box.left) + "px";
    el.style.top = Math.round(box.top) + "px";
    el.style.width = Math.round(box.width) + "px";
    el.style.height = Math.round(box.height) + "px";
  }

  function dummySettingsReady() {
    const wrap = dummyModelWrap || document.getElementById("flowdoverz-dummy-model-menu");
    if (!(wrap instanceof HTMLElement) || !wrap.isConnected) return false;
    if (wrap.getAttribute("data-fd-off") === "1") return false;
    const r = wrap.getBoundingClientRect();
    return r.width > 40 && r.height > 20;
  }

  function armSettingsLoading() {
    if (!portalConnected) return;
    settingsLoadArmedAt = Date.now();
    settingsLoadUntil = settingsLoadArmedAt + 1600;
    if (settingsLoadTimer) window.clearTimeout(settingsLoadTimer);
    let painted = false;
    const tick = () => {
      settingsLoadTimer = 0;
      if (!portalConnected || Date.now() > settingsLoadUntil) {
        hideSettingsLoadingCover();
        return;
      }
      const panel = findNativeSettingsPanelRoots()[0] || null;
      if (!(panel instanceof HTMLElement)) {
        settingsLoadTimer = window.setTimeout(tick, 32);
        return;
      }
      if (dummySettingsReady()) {
        hideSettingsLoadingCover();
        return;
      }
      showSettingsLoadingCover(panel);
      if (!painted) {
        painted = true;
        paintJinSettingsPanel();
      }
      settingsLoadTimer = window.setTimeout(tick, 32);
    };
    tick();
  }

  function onSettingsChipPointerDown(event) {
    if (!portalConnected) return;
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;
    if (target.closest(".flowdoverz-settings-model-select")) return;
    const chip = findSettingsChipFromTarget(target);
    if (!(chip instanceof HTMLElement)) return;
    settingsModelKeepUntil = Date.now() + 12000;
    settingsModelStablePanel = null;
    settingsModelLastHeavyAt = 0;
    armSettingsLoading();
    window.setTimeout(() => {
      if (!portalConnected) return;
      paintJinSettingsPanel();
    }, 120);
    window.setTimeout(() => {
      if (!portalConnected) return;
      paintJinSettingsPanel();
    }, 350);
  }

  function onSettingsChipClick(event) {
    if (!portalConnected) return;
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;
    if (target.closest(".flowdoverz-settings-model-select")) return;
    const chip = findSettingsChipFromTarget(target);
    if (!(chip instanceof HTMLElement)) return;
    settingsModelKeepUntil = Date.now() + 12000;
    window.setTimeout(() => paintJinSettingsPanel(), 80);
  }

  function injectFakeModelSelect() {
    const legacy = document.getElementById("flowdoverz-model-select");
    if (legacy) legacy.remove();
    // Always tear down the dummy replacement panel — native Flow UI only.
    if (settingsPanelOpen || document.getElementById("flowdoverz-settings-panel")) {
      closeFakeSettingsPanel();
    }
    document.querySelectorAll("[data-flowdoverz-hide-native-settings]").forEach((el) => {
      el.removeAttribute("data-flowdoverz-hide-native-settings");
    });
  }

  function findNativeDurationGroup() {
    const candidates = document.querySelectorAll("div, span, [role='group'], [role='radiogroup']");
    let best = null;
    let bestScore = 0;
    for (const el of candidates) {
      if (!(el instanceof HTMLElement)) continue;
      if (el.id === "flowdoverz-duration-bar") continue;
      if (el.closest("#flowdoverz-duration-bar")) continue;
      const text = normalize(el.innerText || "");
      if (!text || text.length > 40) continue;
      if (!/\b4\s*s\b/i.test(text) || !/\b6\s*s\b/i.test(text) || !/\b8\s*s\b/i.test(text)) {
        continue;
      }
      // Prefer compact track that is only the duration control.
      if (/video|image|frames|ingredients|credits|omni|veo|quality/i.test(text)) continue;
      const rect = el.getBoundingClientRect();
      if (rect.width < 120 || rect.height < 24 || rect.height > 64) continue;
      const score = 1000 - Math.abs(rect.height - 36) - Math.abs(rect.width - 280) * 0.05;
      if (score > bestScore) {
        bestScore = score;
        best = el;
      }
    }
    return best;
  }

  function findDurationButtons() {
    const found = { 4: null, 6: null, 8: null, 10: null };
    const group = findNativeDurationGroup();
    const scope = group || document;
    scope.querySelectorAll("button, [role='button'], [role='radio'], span, div").forEach((el) => {
      if (!(el instanceof HTMLElement)) return;
      if (el.closest("#flowdoverz-duration-bar")) return;
      const text = normalize(el.innerText || el.textContent || "");
      if (!text || text.length > 6) return;
      const match = text.match(/^(4|6|8|10)\s*s$/i);
      if (!match) return;
      if (el.children.length > 2) return;
      const n = Number(match[1]);
      const clickable =
        el.closest("button, [role='button'], [role='radio']") || el;
      if (!(clickable instanceof HTMLElement)) return;
      if (!found[n] || clickable.getBoundingClientRect().width < found[n].getBoundingClientRect().width) {
        found[n] = clickable;
      }
    });
    return found;
  }

  function durationLooksSelected(el) {
    if (!(el instanceof HTMLElement)) return false;
    if (el.getAttribute("aria-checked") === "true") return true;
    if (el.getAttribute("aria-pressed") === "true") return true;
    if (el.getAttribute("aria-selected") === "true") return true;
    if (el.getAttribute("data-state") === "on" || el.getAttribute("data-state") === "checked") {
      return true;
    }
    const cls = String(el.className || "");
    if (/selected|active|checked/i.test(cls)) return true;
    return false;
  }

  function findBatchX1Anchor() {
    const nodes = document.querySelectorAll("button, [role='button'], span, div");
    for (const el of nodes) {
      if (!(el instanceof HTMLElement)) continue;
      const text = normalize(el.innerText || el.textContent || "");
      if (text !== "x1") continue;
      const rect = el.getBoundingClientRect();
      if (rect.width < 40 || rect.height < 18 || rect.height > 64) continue;
      return el.closest("button, [role='button']") || el;
    }
    return null;
  }

  function updateFakeDurationActive() {
    const bar = document.getElementById("flowdoverz-duration-bar");
    if (!bar) return;
    bar.querySelectorAll("[data-flowdoverz-duration]").forEach((btn) => {
      if (!(btn instanceof HTMLElement)) return;
      const n = Number(btn.getAttribute("data-flowdoverz-duration"));
      if (n === preferredDuration) btn.setAttribute("data-active", "true");
      else btn.removeAttribute("data-active");
    });
  }

  function injectFakeDurationBar() {
    const model = findModelTriggerButton();
    const x1 = findBatchX1Anchor();
    if (!(model instanceof HTMLElement) && !(x1 instanceof HTMLElement)) return;

    let bar = document.getElementById("flowdoverz-duration-bar");
    if (!(bar instanceof HTMLElement) || !bar.isConnected) {
      bar = document.createElement("div");
      bar.id = "flowdoverz-duration-bar";
      bar.setAttribute("role", "radiogroup");
      bar.setAttribute("aria-label", "Duration");
      [4, 6, 8].forEach((n) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.setAttribute("data-flowdoverz-duration", String(n));
        btn.setAttribute("role", "radio");
        btn.textContent = `${n}s`;
        btn.addEventListener(
          "click",
          (event) => {
            event.preventDefault();
            event.stopPropagation();
            preferredDuration = n;
            publishDuration();
            updateFakeDurationActive();
          },
          true
        );
        bar.appendChild(btn);
      });
    }

    // Place directly under the model chip — same layout as Lite (model → duration → x1).
    if (model instanceof HTMLElement && model.parentElement) {
      if (bar.previousElementSibling !== model) {
        model.parentElement.insertBefore(bar, model.nextSibling);
      }
      const rect = model.getBoundingClientRect();
      const w = Math.round(rect.width);
      if (w > 120) {
        bar.style.width = `${w}px`;
        bar.style.maxWidth = `${w}px`;
      }
    } else if (x1 instanceof HTMLElement && x1.parentElement) {
      if (bar.parentElement !== x1.parentElement || bar.nextElementSibling !== x1) {
        x1.parentElement.insertBefore(bar, x1);
      }
      const w = Math.round(x1.getBoundingClientRect().width);
      if (w > 120) {
        bar.style.width = `${w}px`;
        bar.style.maxWidth = `${w}px`;
      }
    }

    updateFakeDurationActive();
  }

  /** Omni Flash only: same 4s/6s/8s track design as Veo Lite; default 8s. */
  function paintDurationAndBatch() {
    const isOmni = selectedModel === "Omni Flash";
    const nativeGroup = findNativeDurationGroup();
    const opts = findDurationButtons();

    if (opts[10]) {
      opts[10].setAttribute("data-flowdoverz-hide-10s", "true");
    }

    document.querySelectorAll("button, [role='button'], [role='radio'], span").forEach((el) => {
      if (!(el instanceof HTMLElement)) return;
      const text = normalize(el.innerText || el.textContent || "");
      if (!text || text.length > 10 || el.children.length > 2) return;
      if (/^x([2-9]\d*)$/i.test(text)) el.setAttribute("data-flowdoverz-hide-batch", "true");
    });

    if (!isOmni) {
      const fake = document.getElementById("flowdoverz-duration-bar");
      if (fake) fake.remove();
      // Leave Google's native duration alone for Lite/Fast/Quality.
      if (nativeGroup) {
        nativeGroup.removeAttribute("data-flowdoverz-duration-native");
        nativeGroup.removeAttribute("data-flowdoverz-hide-duration");
      }
      if (durationDefaultForModel === "Omni Flash") durationDefaultForModel = "";
      publishDuration();
      return;
    }

    // Omni: prefer native duration if Google already shows 4/6/8 (same design as Lite).
    // Only inject our bar when native is missing — never hide a working native track.
    [4, 6, 8].forEach((n) => {
      const el = opts[n];
      if (!(el instanceof HTMLElement)) return;
      el.removeAttribute("data-flowdoverz-hide-10s");
      el.removeAttribute("hidden");
      el.style.removeProperty("display");
      el.style.removeProperty("visibility");
      el.style.removeProperty("opacity");
    });

    nativeGroup && nativeGroup.setAttribute("data-flowdoverz-duration-native", "true");
    if (nativeGroup) nativeGroup.removeAttribute("data-flowdoverz-hide-duration");
    const fake = document.getElementById("flowdoverz-duration-bar");
    if (fake) fake.remove();

    if (selectedModel !== durationDefaultForModel) {
      durationDefaultForModel = selectedModel;
      preferredDuration = 8;
      publishDuration();
      const eight = opts[8];
      if (
        eight &&
        !durationLooksSelected(eight) &&
        Date.now() - lastDurationForceAt > 1200 &&
        !isMainCreatePageVisible()
      ) {
        lastDurationForceAt = Date.now();
        simulateClick(eight);
      }
      updateFakeDurationActive();
    } else {
      publishDuration();
      updateFakeDurationActive();
    }
  }

  function noteNativeDurationClick(target) {
    if (!(target instanceof Element)) return;
    if (target.closest("#flowdoverz-duration-bar")) return;
    let node = target;
    for (let depth = 0; node && depth < 4; depth += 1) {
      const text = normalize(node.innerText || node.textContent || "");
      const match = text && text.length <= 6 && text.match(/^(4|6|8)\s*s$/i);
      if (match) {
        preferredDuration = Number(match[1]);
        publishDuration();
        return;
      }
      node = node.parentElement;
    }
  }

  function findProfilePopover() {
    const candidates = document.querySelectorAll(
      '[role="dialog"], [role="menu"], [data-radix-popper-content-wrapper], [data-radix-menu-content]'
    );
    for (const el of candidates) {
      if (!(el instanceof HTMLElement)) continue;
      const text = normalize(el.innerText || el.textContent || "");
      const rect = el.getBoundingClientRect();
      if (rect.width < 180 || rect.height < 80) continue;
      const hasAccountActions = /(create\s*avatar|manage\s*membership|sign\s*out)/i.test(text);
      const hasCreditsUi = /get\s*ai\s*credits|google\s*flow\s*credits/i.test(text);
      const hasEmail = /[^\s@]+@[^\s@]+\.[^\s@]+/.test(text);
      if (hasAccountActions && (hasCreditsUi || hasEmail)) return el;
      if (hasEmail && (hasCreditsUi || /create\s*avatar/i.test(text) || /\bgoogle\b/i.test(text))) return el;
    }
    return null;
  }

  function paintProfileCredits(pop) {
    if (!(pop instanceof HTMLElement)) return;

    pop.querySelectorAll('a[href*="flow_ai_credits_page"], a[href*="one.google.com/ai"], a[href*="credits"]').forEach((link) => {
      if (!(link instanceof HTMLElement)) return;
      link.setAttribute("data-flowdoverz-hide-credit", "1");
      link.style.setProperty("display", "none", "important");
      link.style.setProperty("visibility", "hidden", "important");
      link.style.setProperty("height", "0", "important");
      link.style.setProperty("margin", "0", "important");
      link.style.setProperty("padding", "0", "important");
      if (link.parentElement && (link.parentElement.tagName === "LI" || link.parentElement.tagName === "DIV")) {
        link.parentElement.setAttribute("data-flowdoverz-hide-credit", "1");
        link.parentElement.style.setProperty("display", "none", "important");
        link.parentElement.style.setProperty("visibility", "hidden", "important");
        link.parentElement.style.setProperty("height", "0", "important");
        link.parentElement.style.setProperty("margin", "0", "important");
        link.parentElement.style.setProperty("padding", "0", "important");
      }
    });

    pop.querySelectorAll("span, div, p, a, li").forEach((el) => {
      if (!(el instanceof HTMLElement)) return;
      const text = normalize(el.innerText || el.textContent || "");
      if (
        /créditos\s*do\s*google\s*flow|créditos\s*de\s*ia|usados\s*quando\s*você\s*fica\s*sem\s*créditos|get\s*ai\s*credits|google\s*flow\s*credits|0\s*créditos/i.test(
          text
        )
      ) {
        el.setAttribute("data-flowdoverz-hide-credit", "1");
        el.style.setProperty("display", "none", "important");
        el.style.setProperty("visibility", "hidden", "important");
        el.style.setProperty("height", "0", "important");
        el.style.setProperty("margin", "0", "important");
        el.style.setProperty("padding", "0", "important");
        if (el.parentElement && (el.parentElement.tagName === "LI" || el.parentElement.tagName === "DIV")) {
          el.parentElement.setAttribute("data-flowdoverz-hide-credit", "1");
          el.parentElement.style.setProperty("display", "none", "important");
          el.parentElement.style.setProperty("visibility", "hidden", "important");
          el.parentElement.style.setProperty("height", "0", "important");
          el.parentElement.style.setProperty("margin", "0", "important");
          el.parentElement.style.setProperty("padding", "0", "important");
        }
      }
    });
  }

  function isIdentityChromeText(text) {
    return /credits|privacy|terms|licenses|watermark|commit|create\s*avatar|manage\s*membership|sign\s*out|get\s*ai|used when|visible|off|on|google(?!\s*flow)/i.test(
      text
    );
  }

  function applyLogoToAvatarEl(el) {
    if (!(el instanceof HTMLElement)) return;
    el.setAttribute("data-flowdoverz-profile-avatar", "1");
    el.style.setProperty("background-image", `url("${LOGO_URL}")`, "important");
    el.style.setProperty("background-size", "cover", "important");
    el.style.setProperty("background-position", "center", "important");
    el.style.setProperty("background-repeat", "no-repeat", "important");
    el.style.setProperty("color", "transparent", "important");
    el.style.setProperty("-webkit-text-fill-color", "transparent", "important");
  }

  /**
   * Paint FlowDoverz into the native profile layout (same design as Google Flow).
   * No custom overlay card — only replace name / email / avatar content.
   */
  function paintNativeIdentity(pop) {
    if (!(pop instanceof HTMLElement) || !portalConnected) return;
    injectStyles();

    const popRect = pop.getBoundingClientRect();
    const zoneTop = popRect.top + 36;
    const zoneBottom = popRect.top + 200;
    let emailEl = null;

    // 1) Email — keep native typography, swap text only
    pop.querySelectorAll("div, span, p, a").forEach((el) => {
      if (!(el instanceof HTMLElement)) return;
      if (el.children.length > 0) return;
      if (el.closest('a[href*="credits"], a[href*="flow_ai_credits"]')) return;
      const text = normalize(el.textContent || "");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text)) return;
      const rect = el.getBoundingClientRect();
      if (rect.top < zoneTop || rect.top > zoneBottom) return;
      emailEl = el;
      if (text !== fakeEmail) el.textContent = fakeEmail;
    });

    // 2) Display name (Pak Tools / real name) — same node, new text
    const nameRoot = emailEl?.parentElement?.parentElement || emailEl?.parentElement || pop;
    let nameEl = null;
    let bestDist = Infinity;
    const emailTop = emailEl ? emailEl.getBoundingClientRect().top : zoneTop + 80;

    nameRoot.querySelectorAll("div, span, p, strong, b, h1, h2, h3, a").forEach((el) => {
      if (!(el instanceof HTMLElement)) return;
      if (el === emailEl) return;
      if (emailEl && el.contains(emailEl)) return;
      if (el.children.length > 0) return;
      if (el.closest('a[href*="credits"], a[href*="flow_ai_credits"]')) return;
      const text = normalize(el.textContent || "");
      if (!text || text.length < 2 || text.length > 42) return;
      if (isIdentityChromeText(text) || isNumberedCreditsLabel(text)) return;
      if (/^\d/.test(text)) return;
      const rect = el.getBoundingClientRect();
      if (rect.top < zoneTop || rect.top > zoneBottom) return;
      if (emailEl && rect.top > emailTop + 4) return;
      const dist = emailEl ? emailTop - rect.top : Math.abs(rect.top - zoneTop);
      const force =
        /pak\s*tools|jin\s*tools|flow\s*by\s*pak|nex\s*lev|flowdoverz/i.test(text) ||
        (emailEl && (el.nextElementSibling === emailEl || el.parentElement === emailEl.parentElement));
      if (!force && dist > 72) return;
      if (dist < bestDist) {
        bestDist = dist;
        nameEl = el;
      }
    });
    if (nameEl && normalize(nameEl.textContent) !== DISPLAY_NAME) {
      nameEl.textContent = DISPLAY_NAME;
    }

    // 3) Avatar photo — swap src, keep size/radius
    pop.querySelectorAll("img").forEach((img) => {
      if (!(img instanceof HTMLImageElement)) return;
      if (img.closest('a[href*="credits"]')) return;
      const rect = img.getBoundingClientRect();
      if (rect.top < zoneTop || rect.top > zoneBottom) return;
      if (rect.width < 28 || rect.height < 28 || rect.width > 100 || rect.height > 100) return;
      const ratio = rect.width / Math.max(rect.height, 1);
      if (ratio < 0.7 || ratio > 1.4) return;
      if (img.getAttribute("data-flowdoverz-profile-logo") === "1" && img.src === LOGO_URL) return;
      img.setAttribute("data-flowdoverz-profile-logo", "1");
      img.removeAttribute("srcset");
      img.srcset = "";
      img.src = LOGO_URL;
      img.alt = DISPLAY_NAME;
      img.style.setProperty("object-fit", "cover", "important");
    });

    // 4) Letter avatar (P / N) — same circle, logo fill
    pop.querySelectorAll("div, span, button").forEach((el) => {
      if (!(el instanceof HTMLElement)) return;
      if (el.closest('a[href*="credits"]')) return;
      const own = normalize(el.innerText || el.textContent || "");
      if (own.length !== 1 || !/^[A-Za-z]$/.test(own)) return;
      const rect = el.getBoundingClientRect();
      if (rect.top < zoneTop || rect.top > zoneBottom) return;
      if (rect.width < 28 || rect.height < 28 || rect.width > 96 || rect.height > 96) return;
      if (Math.abs(rect.width - rect.height) > 12) return;
      applyLogoToAvatarEl(el);
    });

    // Catch leftover tool names anywhere in pop header
    pop.querySelectorAll("div, span, p, strong, b").forEach((el) => {
      if (!(el instanceof HTMLElement) || el.children.length > 0) return;
      const text = normalize(el.textContent || "");
      if (/^(pak\s*tools|jin\s*tools|flow\s*by\s*pak)$/i.test(text)) {
        el.textContent = DISPLAY_NAME;
      }
    });
  }

  function paintHeaderAvatarNative() {
    if (!portalConnected) return;
    injectStyles();

    document.querySelectorAll("header img, [role='banner'] img").forEach((img) => {
      if (!(img instanceof HTMLImageElement)) return;
      const rect = img.getBoundingClientRect();
      if (rect.top > 100 || rect.top < 0) return;
      if (rect.width < 28 || rect.height < 28 || rect.width > 72 || rect.height > 72) return;
      if (rect.right < window.innerWidth * 0.55) return;
      if (img.getAttribute("data-flowdoverz-profile-logo") === "1" && img.src === LOGO_URL) return;
      img.setAttribute("data-flowdoverz-profile-logo", "1");
      img.removeAttribute("srcset");
      img.srcset = "";
      img.src = LOGO_URL;
      img.alt = DISPLAY_NAME;
      img.style.setProperty("object-fit", "cover", "important");
    });

    document
      .querySelectorAll("header div, header span, header button, [role='banner'] div, [role='banner'] span, [role='banner'] button")
      .forEach((el) => {
        if (!(el instanceof HTMLElement)) return;
        const text = normalize(el.innerText || el.textContent || "");
        if (text.length !== 1 || !/^[A-Za-z]$/.test(text)) return;
        const rect = el.getBoundingClientRect();
        if (rect.top > 100 || rect.top < 0) return;
        if (rect.width < 28 || rect.height < 28 || rect.width > 72 || rect.height > 72) return;
        if (Math.abs(rect.width - rect.height) > 12) return;
        if (rect.right < window.innerWidth * 0.55) return;
        applyLogoToAvatarEl(el);
      });
  }

  function sealAndPaintProfile(pop) {
    if (!(pop instanceof HTMLElement) || !portalConnected) return false;
    paintNativeIdentity(pop);
    paintProfileCredits(pop);
    hideZeroCreditsUi(pop);
    let node = pop;
    for (let i = 0; node && node !== document.body && i < 8; i += 1) {
      if (node instanceof HTMLElement) {
        node.setAttribute("data-flowdoverz-identity-ok", "1");
        node.removeAttribute("data-flowdoverz-identity-pending");
      }
      node = node.parentElement;
    }
    return true;
  }

  function paintIdentity() {
    if (!portalConnected) return;

    try {
      chrome.storage.local.get(["activeSlot"], (data) => {
        const next = slotToEmailIndex(data && data.activeSlot);
        if (next && next !== emailIndex) {
          emailIndex = next;
          fakeEmail = emailFromIndex(emailIndex);
        }
      });
    } catch (_error) {}

    const orphanCard = document.getElementById("flowdoverz-identity-card");
    if (orphanCard) orphanCard.remove();
    const orphanCover = document.getElementById("flowdoverz-header-logo-cover");
    if (orphanCover) orphanCover.remove();

    const pop = findProfilePopover();
    if (pop) sealAndPaintProfile(pop);
    paintHeaderAvatarNative();
  }

  function stopIdentityArmObserver() {
    if (paintObserver) {
      paintObserver.disconnect();
      paintObserver = null;
    }
    if (identityArmTimer) {
      window.clearTimeout(identityArmTimer);
      identityArmTimer = 0;
    }
    identityArmUntil = 0;
    if (findProfilePopover()) return;
    try {
      document.documentElement.removeAttribute("data-flowdoverz-hide-identity");
    } catch (_error) {}
    document.querySelectorAll("[data-flowdoverz-identity-pending]").forEach((el) => {
      el.removeAttribute("data-flowdoverz-identity-pending");
    });
  }

  function armProfileIdentityWatch(ms) {
    identityArmUntil = Date.now() + (ms || 1600);
    injectStyles();
    try {
      document.documentElement.setAttribute("data-flowdoverz-hide-identity", "1");
    } catch (_error) {}

    if (paintObserver) {
      paintObserver.disconnect();
      paintObserver = null;
    }
    paintObserver = new MutationObserver(() => {
      if (!portalConnected) {
        stopIdentityArmObserver();
        return;
      }
      const pop = findProfilePopover();
      if (pop) sealAndPaintProfile(pop);
      else if (Date.now() > identityArmUntil) stopIdentityArmObserver();
    });
    const root = document.body || document.documentElement;
    paintObserver.observe(root, { childList: true, subtree: true });

    const popNow = findProfilePopover();
    if (popNow) sealAndPaintProfile(popNow);

    if (identityArmTimer) {
      window.clearTimeout(identityArmTimer);
      identityArmTimer = 0;
    }
    const tick = () => {
      identityArmTimer = 0;
      if (!portalConnected) {
        stopIdentityArmObserver();
        return;
      }
      const pop = findProfilePopover();
      if (pop) sealAndPaintProfile(pop);
      else paintHeaderAvatarNative();

      if (Date.now() < identityArmUntil) {
        identityArmTimer = window.setTimeout(tick, 32);
      } else {
        stopIdentityArmObserver();
      }
    };
    identityArmTimer = window.setTimeout(tick, 0);
  }

  function removeLegacyJunk() {
    const fake = document.getElementById("flowdoverz-fake-generate");
    if (fake) fake.remove();
    const menu = document.getElementById("flowdoverz-fake-model-menu");
    if (menu) menu.remove();
    document.querySelectorAll("[data-flowdoverz-suppress-google-menu]").forEach((el) => {
      el.removeAttribute("data-flowdoverz-suppress-google-menu");
    });
    // Do NOT clear data-flowdoverz-hide-native-model here — toggling it every
    // paint frame makes Flow's settings popover close by itself.
    if (!isSceneEditorPage()) {
      document.querySelectorAll("[data-flowdoverz-hide-history-rail], [data-flowdoverz-hide-edit-composer]").forEach((el) => {
        el.removeAttribute("data-flowdoverz-hide-history-rail");
        el.removeAttribute("data-flowdoverz-hide-edit-composer");
      });
    }
  }

  function isMainCreatePageVisible() {
    const nodes = document.querySelectorAll(
      "textarea, input, [contenteditable='true'], [placeholder], [aria-label], [data-placeholder]"
    );
    for (const el of nodes) {
      if (!(el instanceof HTMLElement)) continue;
      const ph = normalize(
        [el.getAttribute("placeholder"), el.getAttribute("aria-label"), el.getAttribute("data-placeholder")]
          .filter(Boolean)
          .join(" ")
      );
      if (!/what\s*do\s*you\s*want\s*to\s*create/i.test(ph)) continue;
      const r = el.getBoundingClientRect();
      if (r.width > 80 && r.height > 12 && r.bottom > 40 && r.top < window.innerHeight - 8) {
        return true;
      }
    }
    return false;
  }

  function isPlayerChromeVisible() {
    const buttons = document.querySelectorAll("button, [role='button'], a, span, div");
    for (const el of buttons) {
      if (!(el instanceof HTMLElement)) continue;
      const text = normalize(el.innerText || el.getAttribute("aria-label") || "");
      if (text.length > 48) continue;
      if (!/hide\s*history|show\s*history/i.test(text)) continue;
      const r = el.getBoundingClientRect();
      if (r.width > 24 && r.top >= 0 && r.top < 140) return true;
    }
    return false;
  }

  function restoreComposerGenerate() {
    keepDummyOffGenerate(dummyModelWrap || document.getElementById("flowdoverz-dummy-model-menu"));
    document.querySelectorAll("[data-flowdoverz-dummy-host]").forEach((el) => {
      if (!(el instanceof HTMLElement)) return;
      const r = el.getBoundingClientRect();
      let coversGenerate =
        isGenerateOrInfoButton(el) ||
        r.height > 80 ||
        r.width > 560 ||
        (r.bottom > window.innerHeight - 120 && r.right > window.innerWidth - 140 && r.width <= 72);
      if (!coversGenerate && el.querySelector) {
        el.querySelectorAll("button, [role='button']").forEach((child) => {
          if (isGenerateOrInfoButton(child)) coversGenerate = true;
        });
      }
      if (!coversGenerate) return;
      el.removeAttribute("data-flowdoverz-dummy-host");
      el.removeAttribute("data-flowdoverz-dummy-label");
      try {
        el.style.removeProperty("pointer-events");
      } catch (_e) {}
    });
    document.querySelectorAll("button, [role='button']").forEach((btn) => {
      if (!(btn instanceof HTMLElement)) return;
      if (!isGenerateOrInfoButton(btn)) return;
      btn.removeAttribute("data-fake-model");
      btn.removeAttribute("data-fake-model-inline");
      btn.removeAttribute("data-hide-submit");
      btn.removeAttribute("data-flowdoverz-hide-native-model");
      btn.removeAttribute("data-flowdoverz-hide-native-settings");
      btn.removeAttribute("data-flowdoverz-dummy-host");
      btn.removeAttribute("data-flowdoverz-dummy-label");
      ["display", "visibility", "opacity", "pointer-events"].forEach((p) => {
        try {
          btn.style.removeProperty(p);
        } catch (_e) {}
      });
      let node = btn.parentElement;
      for (let i = 0; node && i < 4; i += 1) {
        if (!(node instanceof HTMLElement)) break;
        if (node.getAttribute("data-flowdoverz-dummy-host") === "1") {
          node.removeAttribute("data-flowdoverz-dummy-host");
          try {
            node.style.removeProperty("pointer-events");
          } catch (_e) {}
        }
        node = node.parentElement;
      }
    });
  }

  function isGenerateOrInfoButton(el) {
    if (!(el instanceof HTMLElement)) return false;
    const label = normalize(
      [el.getAttribute("aria-label"), el.getAttribute("title"), el.innerText, el.textContent]
        .filter(Boolean)
        .join(" ")
    );
    const icon = el.querySelector && el.querySelector(".google-symbols, i, svg, span");
    const iconText = normalize((icon && (icon.textContent || icon.getAttribute("aria-label"))) || "");
    const blob = label + " " + iconText;
    if (/arrow_forward|send|submit|generate|create|info|priority_high|error|warning/i.test(blob)) {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.width <= 72 && r.height <= 72) return true;
      if (/arrow_forward|send|submit|generate/i.test(blob) && label.length < 40) return true;
    }
    return false;
  }

  function clearSceneLayoutHides() {
    document.querySelectorAll("[data-flowdoverz-hide-history-rail], [data-flowdoverz-hide-edit-composer]").forEach((el) => {
      el.removeAttribute("data-flowdoverz-hide-history-rail");
      el.removeAttribute("data-flowdoverz-hide-edit-composer");
    });
  }

  /** True only on the clip/player page — never on main create. */
  function findDescribeEditsField() {
    const attrNodes = document.querySelectorAll(
      "textarea, input, [contenteditable='true'], [placeholder], [aria-label], [data-placeholder]"
    );
    for (const el of attrNodes) {
      if (!(el instanceof HTMLElement)) continue;
      const ph = normalize(
        [el.getAttribute("placeholder"), el.getAttribute("aria-label"), el.getAttribute("data-placeholder")]
          .filter(Boolean)
          .join(" ")
      );
      if (/describe\s*your\s*edits/i.test(ph)) return el;
      if (/select\s*a\s*clip\s*to\s*edit/i.test(ph)) return el;
    }
    const labeled = document.querySelectorAll("span, div, p, label, button, [role='button']");
    for (const el of labeled) {
      if (!(el instanceof HTMLElement)) continue;
      if (isDummyModelUi(el)) continue;
      if (el.children.length > 4) continue;
      const text = normalize(el.innerText || el.textContent || "");
      if (text.length > 48) continue;
      if (/describe\s*your\s*edits|select\s*a\s*clip\s*to\s*edit/i.test(text)) return el;
    }
    return null;
  }

  function findBottomOmniTrigger() {
    const nodes = document.querySelectorAll("button, [role='button'], span, div");
    for (const el of nodes) {
      if (!(el instanceof HTMLElement)) continue;
      if (isDummyModelUi(el)) continue;
      if (el.getAttribute("data-flowdoverz-model")) continue;
      const text = normalize(el.innerText || el.textContent || "");
      if (!text || text.length > 36) continue;
      if (!/omni\s*flash/i.test(text) && !/veo\s*3\.1/i.test(text)) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 50 || r.height < 16 || r.height > 72) continue;
      if (r.top < window.innerHeight * 0.52) continue;
      return el;
    }
    return null;
  }

  function isSceneEditorPage() {
    if (isPlayerChromeVisible()) return true;
    if (isMainCreatePageVisible()) return false;
    return Boolean(findDescribeEditsField());
  }

  /**
   * Player page only: hide Omni "Describe your edits" composer.
   * Never touches the main "What do you want to create?" bar or the video player.
   */
  function hideSceneHistoryRail() {
    // Disabled: auto-clicking Hide history broke main-page create.
  }

  function findEditComposerBar(field) {
    if (!(field instanceof HTMLElement) || isDummyModelUi(field)) return null;
    let el = field;
    let best = field;
    for (let i = 0; i < 10 && el; i += 1) {
      if (!(el instanceof HTMLElement)) break;
      if (el === document.documentElement || el === document.body) break;
      const r = el.getBoundingClientRect();
      if (el !== field && (r.height < 24 || r.height > 180)) break;
      if (el !== field && r.width > window.innerWidth * 0.95) break;
      best = el;
      const next = el.parentElement;
      if (next instanceof HTMLElement && (next === document.body || next === document.documentElement)) break;
      if (next instanceof HTMLElement && next.getBoundingClientRect().height > 180) break;
      el = next;
    }
    return best;
  }

  function hidePlayerC1Chip() {
    document.querySelectorAll("button, [role='button'], a, div, span").forEach((el) => {
      if (!(el instanceof HTMLElement)) return;
      const text = normalize(el.innerText || el.textContent || el.getAttribute("aria-label") || "");
      if (!/^c[1-4]$/i.test(text) && !/^⚡\s*c[1-4]$/i.test(text)) return;
      const r = el.getBoundingClientRect();
      if (r.width < 18 || r.height < 18 || r.width > 96 || r.height > 96) return;
      if (r.bottom < window.innerHeight * 0.5) return;
      const chip = el.closest("button, [role='button'], a") || el;
      chip.setAttribute("data-flowdoverz-hide-player-credits", "1");
    });
  }

  function hideSceneEditComposer() {
    [document.documentElement, document.body].forEach((el) => {
      if (!(el instanceof HTMLElement)) return;
      el.removeAttribute("data-flowdoverz-hide-edit-composer");
      try {
        el.style.removeProperty("display");
        el.style.removeProperty("visibility");
      } catch (_e) {}
    });
    if (isMainCreatePageVisible()) {
      try {
        document.documentElement.removeAttribute("data-flowdoverz-player");
      } catch (_e) {}
      document.querySelectorAll("[data-flowdoverz-hide-edit-composer], [data-flowdoverz-hide-player-credits]").forEach((el) => {
        el.removeAttribute("data-flowdoverz-hide-edit-composer");
        el.removeAttribute("data-flowdoverz-hide-player-credits");
      });
      return;
    }

    const onPlayer = isPlayerChromeVisible();
    if (!portalConnected || !onPlayer) return;

    try {
      document.documentElement.setAttribute("data-flowdoverz-player", "1");
    } catch (_e) {}

    const field = findDescribeEditsField() || findBottomOmniTrigger();
    if (field instanceof HTMLElement && isDummyModelUi(field)) {
      hidePlayerC1Chip();
      return;
    }
    const already = field instanceof HTMLElement ? field.closest("[data-flowdoverz-hide-edit-composer='1']") : null;
    const keep = new Set();
    const bar = already instanceof HTMLElement ? already : findEditComposerBar(field);
    if (bar instanceof HTMLElement && isDummyModelUi(bar)) {
      hidePlayerC1Chip();
      return;
    }
    if (bar instanceof HTMLElement && bar !== document.documentElement && bar !== document.body) {
      const box = bar.getBoundingClientRect();
      const t = normalize(bar.innerText || "");
      if (
        box.height >= 24 &&
        box.height <= 180 &&
        box.width < window.innerWidth * 0.95 &&
        !/what\s*do\s*you\s*want\s*to\s*create/i.test(t) &&
        !/^(omni\s*flash|veo\s*3\.1\s*-\s*(lite|fast|quality))$/i.test(t)
      ) {
        bar.setAttribute("data-flowdoverz-hide-edit-composer", "1");
        bar.style.setProperty("display", "none", "important");
        keep.add(bar);
      }
    }

    document.querySelectorAll("[data-flowdoverz-hide-edit-composer]").forEach((el) => {
      if (!keep.has(el)) {
        const text = normalize(el.innerText || el.getAttribute("placeholder") || "");
        if (/select\s*a\s*clip\s*to\s*edit|describe\s*your\s*edits/i.test(text) || el.querySelector?.("[placeholder*='Select a clip to edit' i], [placeholder*='Describe your edits' i], [aria-label*='Select a clip to edit' i]")) {
          keep.add(el);
          return;
        }
        el.removeAttribute("data-flowdoverz-hide-edit-composer");
        try {
          el.style.removeProperty("display");
        } catch (_e2) {}
      }
    });
    hidePlayerC1Chip();
  }

  function paintSceneLayout() {
    hideSceneEditComposer();
    hideExtendVeoOption();
    hideFourKDownloadOption();
  }

  function repairMainCreateBar() {
    // Only peel off OUR leftover hide attrs. Never strip Flow's own inline styles
    // (that closed the Video chip and turned Generate into the orange i).
    const ourAttrs = [
      "data-flowdoverz-hide-native-model",
      "data-flowdoverz-hide-native-settings",
      "data-flowdoverz-stray-model-menu",
      "data-hide-submit",
      "data-hide-tab",
    ];
    if (isMainCreatePageVisible()) {
      ourAttrs.push("data-flowdoverz-hide-edit-composer", "data-flowdoverz-hide-history-rail");
    }
    ourAttrs.forEach((attr) => {
      document.querySelectorAll("[" + attr + "]").forEach((el) => {
        if (!(el instanceof HTMLElement)) return;
        el.removeAttribute(attr);
      });
    });

    const blur = document.getElementById("ct-blur-overlay");
    if (blur) blur.remove();
  }

  function paintUi() {
    if (!portalConnected) return;
    ensureDailyBalance();
    if (!stylesReady) injectStyles();
    removeLegacyJunk();
    if (Date.now() >= identityArmUntil && !findProfilePopover()) {
      try {
        document.documentElement.removeAttribute("data-flowdoverz-hide-identity");
      } catch (_error) {}
    }
    if (typeof clearSceneLayoutHides === "function" && !isSceneEditorPage()) {
      clearSceneLayoutHides();
    }
    repairMainCreateBar();
    restoreComposerGenerate();
    closeStrayNativeGoogleModelMenu();
    {
      const wrap = dummyModelWrap || document.getElementById("flowdoverz-dummy-model-menu");
      const panel = findNativeSettingsPanelRoots()[0] || null;
      if (wrap instanceof HTMLElement && !isDummyMenuOpen() && dummyDriftedOffSettings(wrap, panel)) {
        teardownDummySettingsUi();
      }
    }

    if (isDummyMenuOpen()) {
      restoreComposerGenerate();
      paintJinSettingsPanel();
      return;
    }

    // While the model list is open, still keep settings model row + LP paint.
    if (isModelPickerOpen()) {
      hideSceneEditComposer();
      paintMenu();
      paintJinSettingsPanel();
      return;
    }

    showSelectedModelOnTrigger();
    paintMenu();
    paintCredits();
    paintJinChromeHides();
    hideSettingsChip720p();
    paintJinSettingsPanel();
    tickQueuedDeduction();
    paintDurationAndBatch();
    injectFakeModelSelect();
    paintSceneLayout();
    // Identity only while profile menu is open / recently armed.
    if (findProfilePopover() || Date.now() < identityArmUntil) {
      paintIdentity();
    } else {
      paintHeaderAvatarNative();
    }
    publishSelectedModel();
    fakeModelName = selectedModel || DEFAULT_MODEL;
  }

  function schedulePaint(force) {
    if (!portalConnected) return;
    if (paintScheduled) return;
    paintScheduled = true;
    window.requestAnimationFrame(() => {
      paintScheduled = false;
      if (!portalConnected) return;
      const now = Date.now();
      if (!force && now - lastPaintAt < PAINT_MIN_MS) return;
      lastPaintAt = now;
      try {
        paintUi();
      } catch (_error) {}
    });
  }

  function modelNameFromEventTarget(target) {
    let node = target instanceof Element ? target : null;
    for (let depth = 0; node && depth < 10; depth += 1) {
      const text = normalize(
        [node.getAttribute("aria-label"), node.innerText, node.textContent].filter(Boolean).join(" ")
      );
      if (!text) {
        node = node.parentElement;
        continue;
      }
      if (/lower\s*priority/i.test(text) && !/\bquality\b|\bfast\b|\bomni\b/i.test(text)) return "";
      const name = matchModelName(text);
      if (name) return name;
      if (/\bquality\b/i.test(text) && (/veo/i.test(text) || /3\.1/i.test(text) || depth <= 2)) {
        return "Veo 3.1 - Quality";
      }
      node = node.parentElement;
    }
    return "";
  }

  function signalForceLowerPriority() {
    try {
      window.dispatchEvent(new CustomEvent("flowdoverz-force-lp", { detail: { model: selectedModel } }));
    } catch (_error) {}
    try {
      document.documentElement.setAttribute("data-flowdoverz-force-lp", "1");
    } catch (_error) {}
  }

  function onGenerateIntent() {
    // Network rewrite maps Veo generate keys → veo_3_1_i2v_lite_low_priority.
    // Do NOT open the model menu here — that was aborting generate ("Failed").
    signalForceLowerPriority();
    queueDeduction();
  }

  function deductForModel() {
    queueDeduction();
  }

  /**
   * Only intercept real model picker rows.
   * Never touch the settings panel (Video/Ingredients/aspect/…) even if it
   * contains the selected model name — that was blocking the tab from opening.
   */
  function onModelMenuPointerDown(event) {
    if (!portalConnected || pinLpBusy) return;
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;

    // Our settings model dropdown — never run LP pin / blur (that blinks + closes settings).
    if (target.closest(".flowdoverz-settings-model-select, #flowdoverz-settings-panel")) {
      return;
    }

    const row = target.closest('[role="menuitem"], [role="option"], [role="menuitemradio"]');
    if (!(row instanceof HTMLElement)) return;

    // Also skip if the listbox itself is ours.
    if (row.closest(".flowdoverz-settings-model-select")) return;

    const menu = row.closest('[role="menu"], [role="listbox"], [data-radix-menu-content]');
    if (!(menu instanceof HTMLElement)) return;
    if (menu.closest(".flowdoverz-settings-model-select")) return;

    const menuText = normalize(menu.textContent || "");
    // Always handle real model menus (even when opened from settings popover).
    if (!/veo|omni|priority|quality|fast|lite|flash/i.test(menuText)) return;
    // Skip non-model settings chrome (billing / profile), but not model pickers.
    if (
      /get\s*ai\s*credits|visible\s*watermarking|sign\s*out|manage\s*membership/i.test(menuText) &&
      !/veo|omni|flash|quality|fast|lite/i.test(menuText)
    ) {
      return;
    }

    const rowText = normalize(row.innerText || row.textContent || "");
    if (!rowText || rowText.length > 160) return;

    if (/lower\s*priority/i.test(rowText)) return;

    const modelName = matchModelName(rowText);
    if (!modelName) return;

    // Remember dummy name. Do NOT cancel native click — Jin lets Flow's menu work.
    setSelectedModel(modelName);
    signalForceLowerPriority();
    schedulePaint(true);
  }

  function onClick(event) {
    if (!portalConnected || pinLpBusy) return;
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;

    // Never interfere with profile / account popover.
    const popText = normalize(
      (target.closest('[role="dialog"], [role="menu"], [data-radix-popper-content-wrapper]') || {})
        .textContent || ""
    );
    if (/get\s*ai\s*credits|create\s*avatar|manage\s*membership|sign\s*out|visible\s*watermarking/i.test(popText)) {
      return;
    }

    noteNativeDurationClick(target);

    let node = target;
    for (let depth = 0; node && depth < 4; depth += 1) {
      const text = normalize(node.innerText || node.textContent || "");
      if (
        (node.getAttribute &&
          (node.getAttribute("data-flowdoverz-hide-10s") === "true" ||
            node.getAttribute("data-flowdoverz-hide-batch") === "true" ||
            node.getAttribute("data-flowdoverz-hide-4k") === "1")) ||
        /^10\s*s$/i.test(text) ||
        /^x([2-9]\d*)$/i.test(text) ||
        /^4k$/i.test(text)
      ) {
        if (text.length <= 10) {
          event.preventDefault();
          event.stopPropagation();
          paintDurationAndBatch();
          return;
        }
      }
      node = node.parentElement;
    }

    const label = normalize(
      [target.getAttribute("aria-label"), target.getAttribute("title"), target.textContent]
        .filter(Boolean)
        .join(" ")
    );
    const icon = target.querySelector && target.querySelector(".google-symbols, i, span");
    const iconText = normalize((icon && icon.textContent) || "");
    if (/arrow_forward|generate|submit|create|send/i.test(label + " " + iconText)) {
      // Avoid matching "Create avatar"
      if (/create\s*avatar/i.test(label)) return;
      // Don't open model menu during generate — rewrite handles LP.
      window.setTimeout(() => onGenerateIntent(), 40);
    }
  }

  function onKey(event) {
    if (!portalConnected) return;
    if (event.key === "Escape") {
      closeFakeModelMenus();
      closeFakeSettingsPanel();
      return;
    }
    if (event.key !== "Enter") return;
    if (
      event.target &&
      (event.target.closest("textarea") ||
        event.target.closest('[contenteditable="true"]') ||
        event.target.closest('[role="textbox"]'))
    ) {
      onGenerateIntent();
    }
  }

  function startLoop() {
    if (loopStarted) {
      schedulePaint(true);
      return;
    }
    loopStarted = true;
    injectStyles();
    paintUi();
    paintHeaderAvatarNative();
    paintTimerId = window.setInterval(() => schedulePaint(false), JIN_PAINT_INTERVAL_MS);
  }

  function stopLoop() {
    loopStarted = false;
    identityArmUntil = 0;
    if (identityArmTimer) {
      window.clearTimeout(identityArmTimer);
      identityArmTimer = 0;
    }
    if (paintTimerId) {
      window.clearInterval(paintTimerId);
      paintTimerId = 0;
    }
    stopIdentityArmObserver();
    teardownUi();
  }

  function applyConnectionState(status) {
    const on = status === "connected";
    publishPortalConnected(on);
    if (on) startLoop();
    else stopLoop();
  }

  try {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== "local") return;
      if (changes.status) {
        applyConnectionState(changes.status.newValue);
      }
      if (!portalConnected || !changes.activeSlot) return;
      const next = slotToEmailIndex(changes.activeSlot.newValue);
      if (!next) return;
      emailIndex = next;
      fakeEmail = emailFromIndex(emailIndex);
      paintIdentity();
      paintCredits();
    });
  } catch (_error) {}

  window.addEventListener("flowdoverz-dummy-toggle", onDummyToggleFromMain, true);
  window.addEventListener("flowdoverz-dummy-pick", onDummyPickFromMain, true);
  document.addEventListener("flowdoverz-dummy-pick", onDummyPickFromMain, true);
  document.documentElement.addEventListener("flowdoverz-dummy-pick", onDummyPickFromMain, true);

  document.addEventListener("pointerdown", onSettingsChipPointerDown, true);
  document.addEventListener("click", onSettingsChipClick, true);
  document.addEventListener("pointerdown", onNativeSettingsModelPointerDown, true);
  document.addEventListener("mousedown", onNativeSettingsModelPointerDown, true);
  document.addEventListener("click", onNativeSettingsModelPointerDown, true);
  document.addEventListener("pointerdown", onModelMenuPointerDown, true);
  document.addEventListener("click", onClick, true);
  document.addEventListener("keydown", onKey, true);
  // Jin Tools: also hook form submit + keyboard family for generate deduct.
  window.addEventListener(
    "submit",
    () => {
      if (!portalConnected) return;
      onGenerateIntent();
    },
    true
  );
  ["keydown", "keyup", "keypress"].forEach((type) => {
    document.addEventListener(
      type,
      (event) => {
        if (!portalConnected) return;
        if (event.key !== "Enter") return;
        // Enter in prompt boxes is handled in onKey; keep Jin parity hook lightweight.
      },
      true
    );
  });

  // Jin Tools exposes these helpers on the page (same names).
  try {
    globalThis.cleanText = cleanText;
    globalThis.simulateClick = simulateClick;
    globalThis.queueDeduction = queueDeduction;
  } catch (_error) {}

  // Only arm identity cover when the user opens the account control (top-right).
  document.addEventListener(
    "pointerdown",
    (event) => {
      if (!portalConnected) return;
      const y = event.clientY || 0;
      const x = event.clientX || 0;
      if (y > 120 || x < window.innerWidth * 0.55) return;
      injectStyles();
      try {
        document.documentElement.setAttribute("data-flowdoverz-hide-identity", "1");
      } catch (_error) {}
      if (findProfilePopover()) {
        paintIdentity();
        return;
      }
      armProfileIdentityWatch(1600);
    },
    true
  );

  // Apply fake CSS as soon as we know we are connected — do not wait for
  // loadState/email (that let original credits paint for a frame).
  try {
    chrome.storage.local.get(["status"], (data) => {
      if (data && data.status === "connected") {
        injectStyles();
      } else {
        removeEarlyCreditHide();
      }
    });
  } catch (_error) {
    removeEarlyCreditHide();
  }

  Promise.all([loadState(), resolveEmailIndex()]).then(() => {
    try {
      chrome.storage.local.get(["status"], (data) => {
        applyConnectionState(data && data.status);
      });
    } catch (_error) {
      applyConnectionState("disconnected");
    }
  });
})();
