document.addEventListener("DOMContentLoaded", () => {
  const btnReload = document.getElementById("btnReload");
  const btnCopyEmail = document.getElementById("btnCopyEmail");
  const sessionSelect = document.getElementById("sessionSelect");
  const btnDashboard = document.getElementById("btnDashboard");
  const btnSync = document.getElementById("btnSync");
  const btnLoginPortal = document.getElementById("btnLoginPortal");
  const btnSecurityVerify = document.getElementById("btnSecurityVerify");

  const loggedOutCard = document.getElementById("loggedOutCard");
  const securityBlockedCard = document.getElementById("securityBlockedCard");
  const threatExtensionName = document.getElementById("threatExtensionName");
  const authenticatedSection = document.getElementById("authenticatedSection");

  const statusTitle = document.getElementById("statusTitle");
  const statusSlot = document.getElementById("statusSlot");
  const userInitials = document.getElementById("userInitials");
  const userDisplayName = document.getElementById("userDisplayName");
  const userEmailAddress = document.getElementById("userEmailAddress");
  const adminTag = document.getElementById("adminTag");
  const planValue = document.getElementById("planValue");
  const timeLeftValue = document.getElementById("timeLeftValue");
  const syncTimestamp = document.getElementById("syncTimestamp");

  function formatCurrentTime() {
    const now = new Date();
    const h = String(now.getHours()).padStart(2, "0");
    const m = String(now.getMinutes()).padStart(2, "0");
    return `${h}:${m}`;
  }

  function getInitials(name) {
    if (!name) return "AP";
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  // Carrega status da extensão
  function loadStatus() {
    chrome.runtime.sendMessage({ action: "GET_SESSION_STATUS" }, (res) => {
      if (!res) return;

      // 1. Caso de Bloqueio por Extensão Conflitante / Ameaça de Segurança
      if (res.status === "security_blocked" || (res.securityThreat && res.securityThreat.detected)) {
        securityBlockedCard.style.display = "block";
        loggedOutCard.style.display = "none";
        authenticatedSection.style.display = "none";
        threatExtensionName.textContent = (res.securityThreat && res.securityThreat.name) || "Cookie-Editor / Extrator";
        return;
      }

      securityBlockedCard.style.display = "none";

      // 2. Caso Deslogado
      if (!res.isLoggedIn || !res.userEmail || res.status === "disconnected") {
        loggedOutCard.style.display = "block";
        authenticatedSection.style.display = "none";
        return;
      }

      // 3. Caso Logado
      loggedOutCard.style.display = "none";
      authenticatedSection.style.display = "block";

      const slot = res.activeSlot || "C1";

      // Renderiza dinamicamente apenas os slots que realmente existem no banco
      if (Array.isArray(res.available_slots) && res.available_slots.length > 0) {
        sessionSelect.innerHTML = "";
        res.available_slots.forEach((s) => {
          const opt = document.createElement("option");
          opt.value = s.key;
          opt.textContent = s.name || `${s.key} - Conta Ultra`;
          sessionSelect.appendChild(opt);
        });
        sessionSelect.value = slot;
      } else {
        sessionSelect.value = slot;
      }

      statusTitle.textContent = "Connected";
      statusSlot.textContent = `Connected · ${slot}`;

      const name = res.userDisplay || res.accountName || "Usuário";
      const email = res.userEmail;
      const isAdmin = res.userRole === "admin" || res.role === "admin" || email.toLowerCase() === "akiconvertemarketing@gmail.com";

      userDisplayName.textContent = name;
      userEmailAddress.textContent = email;
      userInitials.textContent = getInitials(name);

      if (isAdmin) {
        adminTag.style.display = "inline-block";
        planValue.textContent = "Master Lifetime";
        timeLeftValue.textContent = "Vitalício";
      } else {
        adminTag.style.display = "none";
        planValue.textContent = res.planName || "Solo Pro";
        timeLeftValue.textContent = res.timeLeft || res.timeDisplay || "1h 00m";
      }

      syncTimestamp.textContent = `Last sync: ${res.lastSync || formatCurrentTime()}`;
    });
  }

  loadStatus();

  // Botão de Login no Portal
  if (btnLoginPortal) {
    btnLoginPortal.addEventListener("click", () => {
      chrome.tabs.create({ url: "https://flowaki.lovable.app/login" });
      window.close();
    });
  }

  // Botão de Verificar & Desbloquear
  if (btnSecurityVerify) {
    btnSecurityVerify.addEventListener("click", () => {
      btnSecurityVerify.textContent = "Verificando...";
      chrome.runtime.sendMessage({ action: "syncSession" }, () => {
        setTimeout(() => {
          loadStatus();
          btnSecurityVerify.innerHTML = `
            <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="20 6 9 17 4 12"/>
            </svg>
            <span>Verificar & Desbloquear</span>
          `;
        }, 500);
      });
    });
  }

  // Reload / Refresh
  btnReload.addEventListener("click", () => {
    btnReload.style.transform = "rotate(360deg)";
    btnReload.style.transition = "transform 0.5s ease";
    chrome.runtime.sendMessage({ action: "syncSession" }, () => {
      loadStatus();
    });
    setTimeout(() => {
      btnReload.style.transform = "none";
      btnReload.style.transition = "none";
    }, 500);
  });

  // Copiar E-mail
  btnCopyEmail.addEventListener("click", () => {
    const text = userEmailAddress.textContent;
    if (text) {
      navigator.clipboard.writeText(text).then(() => {
        const orig = btnCopyEmail.textContent;
        btnCopyEmail.textContent = "Copied!";
        setTimeout(() => {
          btnCopyEmail.textContent = orig;
        }, 1500);
      });
    }
  });

  // Abrir Dashboard
  btnDashboard.addEventListener("click", () => {
    chrome.tabs.create({ url: "https://flowaki.lovable.app/" });
  });

  // Sincronizar Agora
  btnSync.addEventListener("click", () => {
    btnSync.innerHTML = `
      <svg class="spin" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"/>
      </svg>
      <span>Syncing...</span>
    `;

    chrome.runtime.sendMessage({ action: "syncSession", slot: sessionSelect.value }, (res) => {
      loadStatus();
      setTimeout(() => {
        btnSync.innerHTML = `
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"/>
          </svg>
          <span>Sync now</span>
        `;
      }, 600);
    });
  });

  // Troca de Sessão
  sessionSelect.addEventListener("change", (e) => {
    const slot = e.target.value;
    chrome.runtime.sendMessage({ action: "SWITCH_SLOT", slot }, () => {
      loadStatus();
    });
  });
});
