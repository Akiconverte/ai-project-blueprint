document.addEventListener("DOMContentLoaded", () => {
  const btnReload = document.getElementById("btnReload");
  const btnCopyEmail = document.getElementById("btnCopyEmail");
  const sessionSelect = document.getElementById("sessionSelect");
  const btnDashboard = document.getElementById("btnDashboard");
  const btnSync = document.getElementById("btnSync");
  const btnLoginPortal = document.getElementById("btnLoginPortal");

  const loggedOutCard = document.getElementById("loggedOutCard");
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
    chrome.runtime.sendMessage({ action: "GET_STATUS" }, (res) => {
      if (!res) return;

      if (!res.isLoggedIn || !res.userEmail) {
        // Modo Deslogado
        loggedOutCard.style.display = "block";
        authenticatedSection.style.display = "none";
        return;
      }

      // Modo Logado
      loggedOutCard.style.display = "none";
      authenticatedSection.style.display = "block";

      const slot = res.activeSlot || "C1";
      sessionSelect.value = slot;

      statusTitle.textContent = "Connected";
      statusSlot.textContent = `Connected · ${slot}`;

      const name = res.accountName || "Usuário";
      const email = res.userEmail;
      const isAdmin = res.role === "admin" || email.toLowerCase() === "akiconvertemarketing@gmail.com";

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
        timeLeftValue.textContent = res.timeDisplay || "30d 0h 00m";
      }

      syncTimestamp.textContent = `Last sync: ${formatCurrentTime()}`;
    });
  }

  loadStatus();

  // Botão de Login no Portal
  if (btnLoginPortal) {
    btnLoginPortal.addEventListener("click", () => {
      chrome.tabs.create({ url: "https://flowaki.lovable.app/auth" });
      window.close();
    });
  }

  // Reload / Refresh
  btnReload.addEventListener("click", () => {
    btnReload.style.transform = "rotate(360deg)";
    btnReload.style.transition = "transform 0.5s ease";
    loadStatus();
    setTimeout(() => {
      btnReload.style.transform = "none";
      btnReload.style.transition = "none";
    }, 500);
  });

  // Copy E-mail
  btnCopyEmail.addEventListener("click", () => {
    const email = userEmailAddress.textContent;
    navigator.clipboard.writeText(email).then(() => {
      btnCopyEmail.textContent = "Copied!";
      setTimeout(() => {
        btnCopyEmail.textContent = "Copy";
      }, 1500);
    });
  });

  // Select Slot (Session 1..5)
  sessionSelect.addEventListener("change", () => {
    const slot = sessionSelect.value;
    statusSlot.textContent = `Switching · ${slot}...`;

    chrome.runtime.sendMessage({ action: "SWITCH_SLOT", slot }, () => {
      statusSlot.textContent = `Connected · ${slot}`;
      syncTimestamp.textContent = `Last sync: ${formatCurrentTime()}`;
    });
  });

  // Dashboard Button
  btnDashboard.addEventListener("click", () => {
    chrome.runtime.sendMessage({ action: "OPEN_DASHBOARD" }, () => {
      window.close();
    });
  });

  // Sync now Button
  btnSync.addEventListener("click", () => {
    btnSync.textContent = "Syncing...";
    const slot = sessionSelect.value;

    chrome.runtime.sendMessage({ action: "SYNC_NOW", slot }, (res) => {
      if (res && res.success) {
        btnSync.textContent = "Synced!";
        statusTitle.textContent = "Connected";
        statusSlot.textContent = `Connected · ${slot}`;
      } else {
        btnSync.textContent = "Error";
      }

      syncTimestamp.textContent = `Last sync: ${formatCurrentTime()}`;
      setTimeout(() => {
        btnSync.innerHTML = `
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"/>
          </svg>
          <span>Sync now</span>
        `;
      }, 1500);
    });
  });
});
