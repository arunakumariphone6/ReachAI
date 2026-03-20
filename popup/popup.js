/**
 * ReachAI – Popup
 * Copyright (c) 2026 Aruankumar Tavva. All rights reserved.
 */
document.addEventListener('DOMContentLoaded', () => {
  'use strict';

  const apiKeyInput = document.getElementById('reach-api-key');
  const toggleKeyBtn = document.getElementById('reach-toggle-key');
  const saveKeyBtn = document.getElementById('reach-save-key');
  const keyStatus = document.getElementById('reach-key-status');
  const toneButtons = document.querySelectorAll('.reach-popup-tone');
  const usageFill = document.getElementById('reach-usage-fill');
  const usageText = document.getElementById('reach-usage-text');
  const planBadge = document.getElementById('reach-plan-badge');
  const licenseInput = document.getElementById('reach-license-key');
  const activateBtn = document.getElementById('reach-activate');
  const licenseStatus = document.getElementById('reach-license-status');
  const savedList = document.getElementById('reach-saved-list');
  const optionsLink = document.getElementById('reach-open-options');

  function setStatus(el, msg, ok) {
    el.textContent = msg;
    el.className = 'reach-popup-status ' + (ok ? 'reach-status-ok' : 'reach-status-err');
  }

  // Load existing settings
  chrome.storage.sync.get(
    { apiKey: '', plan: 'free', defaultTone: 'professional', licenseKey: '' },
    (s) => {
      if (s.apiKey) apiKeyInput.value = s.apiKey;
      if (s.licenseKey) licenseInput.value = s.licenseKey;

      toneButtons.forEach((btn) => {
        btn.classList.toggle('reach-popup-tone-active', btn.dataset.tone === s.defaultTone);
      });

      updatePlanBadge(s.plan);
    }
  );

  // Load usage
  chrome.runtime.sendMessage({ type: 'CHECK_USAGE' }, (resp) => {
    if (!resp) return;
    const limit = resp.remaining === Infinity ? '∞' : resp.used + resp.remaining;
    usageText.textContent = `${resp.used} / ${limit}`;
    const pct = resp.remaining === Infinity ? 0 : (resp.used / (resp.used + resp.remaining)) * 100;
    usageFill.style.width = Math.min(pct, 100) + '%';
    if (pct >= 90) usageFill.style.background = '#d93025';
  });

  // Load saved messages
  chrome.runtime.sendMessage({ type: 'GET_SAVED', limit: 10 }, (resp) => {
    if (!resp || !resp.messages || !resp.messages.length) return;
    savedList.innerHTML = '';
    resp.messages.forEach((m) => {
      const item = document.createElement('div');
      item.className = 'reach-popup-saved-item';

      const meta = document.createElement('div');
      meta.className = 'reach-popup-saved-meta';

      const name = document.createElement('span');
      name.className = 'reach-popup-saved-name';
      name.textContent = m.profileName || 'Unknown';

      const date = document.createElement('span');
      date.className = 'reach-popup-saved-date';
      date.textContent = new Date(m.timestamp).toLocaleDateString();

      meta.appendChild(name);
      meta.appendChild(date);

      const text = document.createElement('div');
      text.className = 'reach-popup-saved-text';
      text.textContent = m.message;

      const copyBtn = document.createElement('button');
      copyBtn.className = 'reach-popup-saved-copy';
      copyBtn.textContent = 'Copy';
      copyBtn.addEventListener('click', () => {
        navigator.clipboard.writeText(m.message).then(() => {
          copyBtn.textContent = 'Copied!';
          setTimeout(() => (copyBtn.textContent = 'Copy'), 1200);
        });
      });

      item.appendChild(meta);
      item.appendChild(text);
      item.appendChild(copyBtn);
      savedList.appendChild(item);
    });
  });

  function updatePlanBadge(plan) {
    if (plan === 'pro') {
      planBadge.textContent = 'PRO';
      planBadge.classList.add('reach-plan-pro');
    } else {
      planBadge.textContent = 'FREE';
      planBadge.classList.remove('reach-plan-pro');
    }
  }

  // Toggle key visibility
  toggleKeyBtn.addEventListener('click', () => {
    const isPassword = apiKeyInput.type === 'password';
    apiKeyInput.type = isPassword ? 'text' : 'password';
  });

  // Save API key
  saveKeyBtn.addEventListener('click', () => {
    const key = apiKeyInput.value.trim();
    if (!key) {
      setStatus(keyStatus, 'Please enter an API key.', false);
      return;
    }
    if (!key.startsWith('sk-')) {
      setStatus(keyStatus, 'Invalid key format. Should start with sk-', false);
      return;
    }
    chrome.storage.sync.set({ apiKey: key }, () => {
      setStatus(keyStatus, 'API key saved securely.', true);
    });
  });

  // Tone selection
  toneButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      toneButtons.forEach((b) => b.classList.remove('reach-popup-tone-active'));
      btn.classList.add('reach-popup-tone-active');
      chrome.storage.sync.set({ defaultTone: btn.dataset.tone });
    });
  });

  // Activate license
  activateBtn.addEventListener('click', () => {
    const key = licenseInput.value.trim();
    if (!key) {
      setStatus(licenseStatus, 'Enter a license key.', false);
      return;
    }
    activateBtn.textContent = 'Validating…';
    activateBtn.disabled = true;

    chrome.runtime.sendMessage({ type: 'VALIDATE_LICENSE', licenseKey: key }, (resp) => {
      activateBtn.textContent = 'Activate Pro';
      activateBtn.disabled = false;

      if (resp && resp.valid) {
        chrome.storage.sync.set({ plan: 'pro', licenseKey: key }, () => {
          setStatus(licenseStatus, 'Pro activated! Enjoy unlimited messages.', true);
          updatePlanBadge('pro');
        });
      } else {
        setStatus(
          licenseStatus,
          resp?.error || 'Invalid license key. Check and try again.',
          false
        );
      }
    });
  });

  // Options link
  optionsLink.addEventListener('click', (e) => {
    e.preventDefault();
    chrome.runtime.openOptionsPage();
  });
});
