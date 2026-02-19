document.addEventListener("DOMContentLoaded", function () {

  /* ================= TAB SWITCH FIX ================= */

  document.querySelectorAll(".tab").forEach(tab => {
    tab.addEventListener("click", () => {

      document.querySelectorAll(".tab")
        .forEach(t => t.classList.remove("active"));

      document.querySelectorAll(".tab-content")
        .forEach(c => c.classList.remove("active"));

      tab.classList.add("active");

      const target = document.getElementById(tab.dataset.tab);
      if (target) target.classList.add("active");
    });
  });

  const scanBtn = document.getElementById("scanPageBtn");
  const riskBadge = document.getElementById("riskBadge");
  const summaryText = document.getElementById("summaryText");
  const aiSummaryBox = document.getElementById("aiSummary");

  const historyList = document.getElementById("historyList");
  const clearHistoryBtn = document.getElementById("clearHistory");
  const exportBtn = document.getElementById("exportHistory");

  const darkToggle = document.getElementById("darkModeToggle");
  const autoScanToggle = document.getElementById("autoScanToggle");

  /* ================= SAFE METER ================= */

  const circle = document.querySelector(".progress-ring__circle");
  let circumference = 0;

  if (circle && circle.r) {
    const radius = circle.r.baseVal.value;
    circumference = 2 * Math.PI * radius;
    circle.style.strokeDasharray = `${circumference} ${circumference}`;
    circle.style.strokeDashoffset = circumference;
  }

  function updateMeter(score) {
    if (circle && circumference) {
      const offset = circumference - (score / 100) * circumference;
      circle.style.strokeDashoffset = offset;
    }

    const scoreText = document.getElementById("scoreText");
    if (scoreText) scoreText.textContent = score;
  }

  /* ================= AI SUMMARY ================= */

  function setAISummary(text) {

    if (!aiSummaryBox) return;

    aiSummaryBox.innerHTML = "";

    const body = document.createElement("div");
    body.style.opacity = "0";
    body.style.transition = "opacity 0.4s ease";

    aiSummaryBox.appendChild(body);

    let i = 0;
    function typeWriter() {
      if (i < text.length) {
        body.textContent += text.charAt(i);
        i++;
        setTimeout(typeWriter, 8);
      }
    }

    typeWriter();

    setTimeout(() => {
      body.style.opacity = "1";
    }, 50);
  }

  /* ================= ANALYZE PAGE ================= */

  function analyzePage(data) {

    const score = data.score;
    const level = data.level;

    updateMeter(score);

    let cls = "safe";
    if (level === "Medium Risk") cls = "warning";
    if (level === "High Risk") cls = "danger";

    if (riskBadge) {
      riskBadge.textContent = level;
      riskBadge.className = "badge " + cls;
    }

    if (summaryText) {
      summaryText.textContent =
        `Security Score: ${score}/100 | Password Fields: ${data.passwordFields || 0}`;
    }

    const confidence = Math.min(95, 60 + Math.abs(50 - score));

    let summary =
      `Security score is ${score}%. Confidence level is ${confidence}%. `;

    if (level === "Safe")
      summary += "Connection appears secure.";

    if (level === "Medium Risk")
      summary += "This site uses insecure HTTP. Data may not be encrypted.";

    if (level === "High Risk")
      summary += "High risk indicators detected. Avoid entering credentials.";

    setAISummary(summary);

    saveHistory(data.url, level);
  }

  /* ================= SCAN CURRENT PAGE ================= */

  function performScan() {

    chrome.tabs.query({ active: true, currentWindow: true }, tabs => {

      if (!tabs[0]) return;

      chrome.tabs.sendMessage(
        tabs[0].id,
        { action: "scanPage" },
        response => {

          if (chrome.runtime.lastError || !response) {
            return;
          }

          analyzePage(response);
        }
      );
    });
  }

  if (scanBtn) {
    scanBtn.addEventListener("click", performScan);
  }

  /* ================= AUTO SCAN ON POPUP OPEN ================= */

  chrome.storage.local.get(["autoScan"], result => {

    const enabled = result.autoScan !== false;

    if (enabled && scanBtn) {
      setTimeout(() => {
        performScan();
      }, 300);
    }
  });

  /* ================= HISTORY ================= */

  function saveHistory(url, risk) {

    chrome.storage.local.get(["history"], result => {

      let history = result.history || [];

      history.unshift(url + " → " + risk);

      chrome.storage.local.set({ history }, loadHistory);
    });
  }

  function loadHistory() {

    if (!historyList) return;

    chrome.storage.local.get(["history"], result => {

      historyList.innerHTML = "";

      (result.history || []).forEach(item => {
        const li = document.createElement("li");
        li.textContent = item;
        historyList.appendChild(li);
      });
    });
  }

  loadHistory();

  if (clearHistoryBtn) {
    clearHistoryBtn.addEventListener("click", () => {
      chrome.storage.local.set({ history: [] }, loadHistory);
    });
  }

  if (exportBtn) {
    exportBtn.addEventListener("click", () => {

      chrome.storage.local.get(["history"], result => {

        const blob = new Blob(
          [JSON.stringify(result.history || [], null, 2)],
          { type: "application/json" }
        );

        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "cyber_shield_history.json";
        a.click();
      });
    });
  }

  /* ================= DARK MODE ================= */

  if (darkToggle) {

    chrome.storage.local.get(["darkMode"], result => {

      const enabled = result.darkMode === true;
      darkToggle.checked = enabled;

      if (enabled) document.body.classList.add("dark");
    });

    darkToggle.addEventListener("change", e => {

      chrome.storage.local.set({ darkMode: e.target.checked });
      document.body.classList.toggle("dark", e.target.checked);
    });
  }

  /* ================= AUTO SCAN TOGGLE ================= */

  if (autoScanToggle) {

    chrome.storage.local.get(["autoScan"], result => {

      const enabled = result.autoScan !== false;

      autoScanToggle.checked = enabled;

      if (result.autoScan === undefined) {
        chrome.storage.local.set({ autoScan: true });
      }
    });

    autoScanToggle.addEventListener("change", e => {
      chrome.storage.local.set({ autoScan: e.target.checked });
    });
  }

});
