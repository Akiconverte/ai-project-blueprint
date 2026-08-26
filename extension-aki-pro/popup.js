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

      // 1. Caso de Bloqueio por Extensão Conflitante
      if (res.status === "security_blocked" || (res.securityThreat && res.securityThreat.detected)) {
        securityBlockedCard.style.display = "block";
        loggedOutCard.style.display = "none";
        authenticatedSection.style.display = "none";
        threatExtensionName.textContent = (res.securityThreat && res.securityThreat.name) || "Cookie-Editor / Extrator";
        return;
      }

      securityBlockedCard.style.display = "none";

      // 2. Caso Deslogado, Expirado ou Bloqueado
      if (!res.isLoggedIn || !res.userEmail || res.status === "disconnected" || res.status === "expired" || res.status === "blocked") {
        loggedOutCard.style.display = "block";
        authenticatedSection.style.display = "none";
        const titleEl = loggedOutCard.querySelector(".logged-out-title");
        const descEl = loggedOutCard.querySelector(".logged-out-desc");
        if (res.status === "expired" && titleEl && descEl) {
          titleEl.textContent = "⏱️ Acesso Expirado";
          descEl.textContent = "Seu plano ou período de teste expirou. Acesse a plataforma para renovar o acesso.";
        } else if (res.status === "blocked" && titleEl && descEl) {
          titleEl.textContent = "🚫 Acesso Bloqueado";
          descEl.textContent = "Sua conta foi suspensa temporariamente pelo administrador.";
        } else if (titleEl && descEl) {
          titleEl.textContent = "🔒 Autenticação Obrigatória";
          descEl.textContent = "Faça login na plataforma Aki Pro para ativar o seu acesso e sincronizar os cookies do Google Flow.";
        }
        return;
      }

      // 3. Caso Logado & Ativo
      loggedOutCard.style.display = "none";
      authenticatedSection.style.display = "block";

      const slot = res.activeSlot || "C1";

      // Renderiza dinamicamente apenas os slots reais usando o UUID como valor estável
      if (Array.isArray(res.available_slots) && res.available_slots.length > 0) {
        sessionSelect.innerHTML = "";
        res.available_slots.forEach((s) => {
          const opt = document.createElement("option");
          opt.value = s.id || s.key;
          opt.textContent = s.name || s.label || `Session ${s.key}`;
          sessionSelect.appendChild(opt);
        });
        sessionSelect.value = res.activeSessionId || res.activeSlot || res.available_slots[0].id;
      } else {
        sessionSelect.value = slot;
      }

      statusTitle.textContent = "Connected";
      statusSlot.textContent = `Connected · ${slot}`;

      const name = res.userDisplay || res.accountName || res.userEmail.split("@")[0] || "Usuário";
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
        timeLeftValue.textContent = res.timeLeft || res.timeDisplay || "30d";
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
      setTimeout(() => {
        btnReload.style.transform = "none";
        btnReload.style.transition = "none";
      }, 500);
    });
  });

  // Copiar E-mail
  if (btnCopyEmail) {
    btnCopyEmail.addEventListener("click", () => {
      const email = userEmailAddress.textContent;
      if (email) {
        navigator.clipboard.writeText(email).then(() => {
          const originalText = btnCopyEmail.textContent;
          btnCopyEmail.textContent = "Copied!";
          btnCopyEmail.style.background = "#22d3ee";
          btnCopyEmail.style.color = "#030712";
          setTimeout(() => {
            btnCopyEmail.textContent = originalText;
            btnCopyEmail.style.background = "";
            btnCopyEmail.style.color = "";
          }, 1500);
        });
      }
    });
  }

  // Troca de Slot por UUID estável
  sessionSelect.addEventListener("change", (e) => {
    const selectedVal = e.target.value;
    chrome.runtime.sendMessage({ action: "SWITCH_SLOT", sessionId: selectedVal, slot: selectedVal }, (res) => {
      loadStatus();
    });
  });

  // Botão Painel Dashboard
  btnDashboard.addEventListener("click", () => {
    chrome.tabs.create({ url: "https://flowaki.lovable.app/" });
    window.close();
  });

  // Botão Sync Now
  btnSync.addEventListener("click", () => {
    const originalContent = btnSync.innerHTML;
    btnSync.innerHTML = `
      <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="animation: spin 1s linear infinite;">
        <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"/>
      </svg>
      <span>Syncing...</span>
    `;
    btnSync.disabled = true;

    const currentSessionId = sessionSelect.value;
    chrome.runtime.sendMessage({ action: "syncSession", sessionId: currentSessionId }, (res) => {
      setTimeout(() => {
        btnSync.innerHTML = originalContent;
        btnSync.disabled = false;
        loadStatus();
      }, 600);
    });
  });
});
