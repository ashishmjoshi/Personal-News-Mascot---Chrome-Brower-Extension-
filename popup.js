document.addEventListener('DOMContentLoaded', function () {
    const toggle = document.getElementById('toggleMascot');
    const status = document.getElementById('status');

    // Load saved state
    chrome.storage.local.get(['mascotEnabled'], function (result) {
        const isEnabled = result.mascotEnabled !== false; // Default true
        toggle.checked = isEnabled;
        status.textContent = isEnabled ? "Enabled" : "Disabled";
    });

    // Save state on change
    toggle.addEventListener('change', function () {
        const isEnabled = toggle.checked;
        status.textContent = isEnabled ? "Enabled" : "Disabled";

        chrome.storage.local.set({ mascotEnabled: isEnabled });

        // Notify content script
        chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) {
            if (tabs[0]) {
                chrome.tabs.sendMessage(tabs[0].id, { action: "toggle", enabled: isEnabled });
            }
        });
    });
});
