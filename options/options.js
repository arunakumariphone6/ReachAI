/**
 * ReachAI – Options
 * Copyright (c) 2026 Aruankumar Tavva. All rights reserved.
 */
document.addEventListener('DOMContentLoaded', () => {
  'use strict';

  const promptArea = document.getElementById('reach-custom-prompt');
  const savePromptBtn = document.getElementById('reach-save-prompt');
  const resetPromptBtn = document.getElementById('reach-reset-prompt');
  const promptStatus = document.getElementById('reach-prompt-status');

  const signatureInput = document.getElementById('reach-signature');
  const saveSignatureBtn = document.getElementById('reach-save-signature');
  const sigStatus = document.getElementById('reach-sig-status');

  const blacklistArea = document.getElementById('reach-blacklist');
  const saveBlacklistBtn = document.getElementById('reach-save-blacklist');
  const blStatus = document.getElementById('reach-bl-status');

  const exportBtn = document.getElementById('reach-export-csv');
  const exportStatus = document.getElementById('reach-export-status');

  const clearDataBtn = document.getElementById('reach-clear-data');
  const resetUsageBtn = document.getElementById('reach-reset-usage');
  const dangerStatus = document.getElementById('reach-danger-status');

  function setStatus(el, msg, ok) {
    el.textContent = msg;
    el.className = 'reach-options-status ' + (ok ? 'reach-status-ok' : 'reach-status-err');
    setTimeout(() => { el.textContent = ''; }, 3000);
  }

  // Load settings
  chrome.storage.sync.get(
    { customPrompt: '', signature: '', blacklist: [], plan: 'free' },
    (s) => {
      promptArea.value = s.customPrompt;
      signatureInput.value = s.signature;
      blacklistArea.value = (s.blacklist || []).join('\n');

      if (s.plan !== 'pro') {
        promptArea.disabled = true;
        savePromptBtn.disabled = true;
        resetPromptBtn.disabled = true;
        exportBtn.disabled = true;
        setStatus(promptStatus, 'Custom prompts require Pro plan.', false);
        setStatus(exportStatus, 'CSV export requires Pro plan.', false);
      }
    }
  );

  // Save custom prompt
  savePromptBtn.addEventListener('click', () => {
    chrome.storage.sync.set({ customPrompt: promptArea.value.trim() }, () => {
      setStatus(promptStatus, 'Custom prompt saved.', true);
    });
  });

  // Reset prompt
  resetPromptBtn.addEventListener('click', () => {
    promptArea.value = '';
    chrome.storage.sync.set({ customPrompt: '' }, () => {
      setStatus(promptStatus, 'Prompt reset to default.', true);
    });
  });

  // Save signature
  saveSignatureBtn.addEventListener('click', () => {
    chrome.storage.sync.set({ signature: signatureInput.value.trim() }, () => {
      setStatus(sigStatus, 'Signature saved.', true);
    });
  });

  // Save blacklist
  saveBlacklistBtn.addEventListener('click', () => {
    const domains = blacklistArea.value
      .split('\n')
      .map((d) => d.trim())
      .filter(Boolean);
    chrome.storage.sync.set({ blacklist: domains }, () => {
      setStatus(blStatus, `Saved ${domains.length} domain(s).`, true);
    });
  });

  // Export CSV
  exportBtn.addEventListener('click', () => {
    chrome.runtime.sendMessage({ type: 'EXPORT_CSV' }, (resp) => {
      if (!resp || !resp.csv) {
        setStatus(exportStatus, 'No messages to export.', false);
        return;
      }
      const blob = new Blob([resp.csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `reachai-messages-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setStatus(exportStatus, 'CSV downloaded.', true);
    });
  });

  // Clear saved data
  clearDataBtn.addEventListener('click', () => {
    if (!confirm('Delete all saved messages? This cannot be undone.')) return;
    chrome.storage.local.set({ savedMessages: [] }, () => {
      setStatus(dangerStatus, 'All saved messages cleared.', true);
    });
  });

  // Reset usage
  resetUsageBtn.addEventListener('click', () => {
    if (!confirm('Reset your monthly usage counter to 0?')) return;
    chrome.storage.sync.set({ messagesThisMonth: 0, monthKey: '' }, () => {
      setStatus(dangerStatus, 'Usage counter reset.', true);
    });
  });
});
