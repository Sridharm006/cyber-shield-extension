chrome.runtime.onInstalled.addListener(() => {
  console.log("Cyber Shield Enabled");

  // Force default autoScan ON
  chrome.storage.local.get(["autoScan"], result => {
    if (result.autoScan === undefined) {
      chrome.storage.local.set({ autoScan: true });
    }
  });
});
