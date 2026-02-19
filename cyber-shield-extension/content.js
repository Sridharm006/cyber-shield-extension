(function () {

  if (window.cyberShieldInjected) return;
  window.cyberShieldInjected = true;

  const suspiciousKeywords = [
    "verify-account",
    "update-password",
    "confirm-login",
    "bank-secure"
  ];

  const trustedDomains = [
    "google.com",
    "microsoft.com",
    "github.com",
    "hackerrank.com",
    "w3schools.com"
  ];

  let collectedSuspiciousLinks = [];

  /* ================= LINK RISK ================= */

  function calculateLinkRisk(link) {

    let score = 0;

    try {
      const urlObj = new URL(link);
      const hostname = urlObj.hostname;

      if (link.startsWith("http://")) score += 20;

      if (/^\d+\.\d+\.\d+\.\d+$/.test(hostname)) score += 50;

      suspiciousKeywords.forEach(k => {
        if (link.toLowerCase().includes(k)) score += 30;
      });

      const dotCount = (hostname.match(/\./g) || []).length;
      if (dotCount > 3) score += 10;

      if (trustedDomains.some(domain => hostname.includes(domain))) {
        score = Math.min(score, 10);
      }

    } catch {
      score += 10;
    }

    return Math.min(100, score);
  }

  /* ================= PAGE RISK ENGINE ================= */

  function calculatePageRisk(url, links = [], passwordFields = 0) {

    let score = 100;

    try {

      const urlObj = new URL(url);
      const hostname = urlObj.hostname;
      const isHTTP = url.startsWith("http://");

      const isIP = /^\d+\.\d+\.\d+\.\d+$/.test(hostname);

      // IP address = very dangerous
      if (isIP) score -= 60;

      // Suspicious patterns
      suspiciousKeywords.forEach(k => {
        if (url.toLowerCase().includes(k)) score -= 40;
      });

      // HTTP is NOT secure → minimum Medium Risk
      if (isHTTP) score -= 30;

      // HTTP + password = HIGH RISK
      if (isHTTP && passwordFields > 0) score -= 30;

      // Too many subdomains
      const dotCount = (hostname.match(/\./g) || []).length;
      if (dotCount > 3) score -= 10;

      // Trusted domains protection (only if HTTPS)
      if (!isHTTP && trustedDomains.some(domain => hostname.includes(domain))) {
        score = Math.max(score, 85);
      }

    } catch {
      score -= 10;
    }

    score = Math.max(0, Math.min(100, score));

    let level = "Safe";

    if (url.startsWith("http://")) level = "Medium Risk";
    if (score < 60) level = "Medium Risk";
    if (score < 35) level = "High Risk";

    return {
      score: Math.round(score),
      level
    };
  }

  /* ================= PROCESS LINKS ================= */

  function processLinks() {

    collectedSuspiciousLinks = [];

    document.querySelectorAll("a").forEach(anchor => {

      if (anchor.dataset.cyberProcessed) return;
      anchor.dataset.cyberProcessed = "true";

      const link = anchor.href;
      if (!link || !link.startsWith("http")) return;

      const risk = calculateLinkRisk(link);

      let color = "#2ecc71";
      if (risk >= 70) color = "#e74c3c";
      else if (risk >= 40) color = "#f39c12";

      anchor.style.color = color;
      anchor.style.fontWeight = "bold";

      if (risk >= 40) {
        collectedSuspiciousLinks.push({ url: link, risk });
      }

      if (risk >= 70) {
        anchor.addEventListener("click", (e) => {
          e.preventDefault();
          alert("🚨 High Risk Link Blocked by Cyber Shield!");
        });
      }
    });

    chrome.storage.local.set({
      suspiciousLinks: collectedSuspiciousLinks
    });
  }

  /* ================= DETECT PAGE ================= */

  function detectPage() {

    const url = window.location.href;

    const passwordFields =
      document.querySelectorAll("input[type='password']").length;

    const links = Array.from(document.querySelectorAll("a"))
      .map(a => a.href)
      .filter(link => link.startsWith("http"));

    const result = calculatePageRisk(url, links, passwordFields);

    return {
      url,
      passwordFields,
      totalLinks: links.length,
      links,
      suspiciousLinks: collectedSuspiciousLinks,
      score: result.score,
      level: result.level
    };
  }

  /* ================= OVERLAY ================= */

  function showOverlay(result) {

    const old = document.getElementById("cyber-shield-overlay");
    if (old) old.remove();

    const color =
      result.level === "Safe" ? "#2ecc71" :
      result.level === "Medium Risk" ? "#f39c12" :
      "#e74c3c";

    const overlay = document.createElement("div");
    overlay.id = "cyber-shield-overlay";

    overlay.innerHTML = `
      <div style="
        position: fixed;
        top: 20px;
        right: 20px;
        z-index: 999999;
        background: white;
        border-left: 6px solid ${color};
        box-shadow: 0 10px 25px rgba(0,0,0,0.3);
        padding: 18px;
        border-radius: 12px;
        font-family: Arial;
        width: 360px;
      ">
        <div style="font-size:16px; font-weight:bold;">
          🛡 Cyber Shield Protection
        </div>
        <div style="margin-top:10px;">
          Risk Level:
          <b style="color:${color}">${result.level}</b>
        </div>
        <div style="margin-top:6px;">
          Security Score: ${result.score}/100
        </div>
      </div>
    `;

    document.body.appendChild(overlay);
    setTimeout(() => overlay.remove(), 5000);
  }

  /* ================= AUTO SCAN FIXED ================= */

  function autoRun() {
    processLinks();
    const result = detectPage();
    showOverlay(result);
  }

  function runIfEnabled() {

    chrome.storage.local.get(["autoScan"], result => {

      const enabled = result.autoScan !== false;

      if (enabled) autoRun();

    });
  }

  // Always trigger after load
  window.addEventListener("load", () => {
    setTimeout(runIfEnabled, 700);
  });

  // Trigger when tab becomes active
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      setTimeout(runIfEnabled, 500);
    }
  });

  // SPA support
  let lastUrl = location.href;

  new MutationObserver(() => {

    if (location.href !== lastUrl) {
      lastUrl = location.href;
      setTimeout(runIfEnabled, 700);
    }

  }).observe(document, { subtree: true, childList: true });

  /* ================= POPUP SUPPORT ================= */

  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {

    if (request.action === "scanPage") {
      processLinks();
      const result = detectPage();
      sendResponse(result);
      return true;
    }
  });

})();
