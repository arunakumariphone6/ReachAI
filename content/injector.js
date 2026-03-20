/**
 * ReachAI – Sidebar Injector
 * Copyright (c) 2026 Aruankumar Tavva. All rights reserved.
 */
(function () {
  'use strict';

  var SIDEBAR_WIDTH = 280;
  var HOST_ID = 'reach-ai-sidebar-host';
  var INJECT_DELAY_MS = 500;
  var SCRAPE_MAX_RETRIES = 8;
  var SCRAPE_RETRY_INTERVAL = 1500;

  var lastUrl = '';
  var debounceTimer = null;

  function isProfilePage() {
    return /^https:\/\/www\.linkedin\.com\/in\/[^/]+/.test(window.location.href);
  }

  function isBlacklisted() {
    return new Promise(function (resolve) {
      chrome.storage.sync.get({ blacklist: [] }, function (s) {
        resolve(s.blacklist.some(function (d) { return window.location.hostname.includes(d); }));
      });
    });
  }

  function removeSidebar() {
    var existing = document.getElementById(HOST_ID);
    if (existing) existing.remove();
    document.body.style.marginRight = '';
  }

  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  function escapeHtml(str) {
    var div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  function scrapeWithRetries() {
    var attempt = 0;
    function tryOnce() {
      var profile = window.ReachAIScraper.scrapeProfile();
      attempt++;
      if (profile.complete || attempt >= SCRAPE_MAX_RETRIES) return Promise.resolve(profile);
      return sleep(SCRAPE_RETRY_INTERVAL).then(tryOnce);
    }
    return tryOnce();
  }

  function injectSidebar() {
    if (document.getElementById(HOST_ID)) return Promise.resolve();

    var host = document.createElement('div');
    host.id = HOST_ID;
    host.style.cssText =
      'position:fixed;top:0;right:0;width:' + SIDEBAR_WIDTH + 'px;height:100vh;' +
      'z-index:2147483647;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;';

    var shadow = host.attachShadow({ mode: 'closed' });

    return Promise.all([
      fetch(chrome.runtime.getURL('content/sidebar.html')).then(function (r) { return r.text(); }),
      fetch(chrome.runtime.getURL('content/sidebar.css')).then(function (r) { return r.text(); })
    ]).then(function (results) {
      var htmlText = results[0];
      var cssText = results[1];

      var style = document.createElement('style');
      style.textContent = cssText;
      shadow.appendChild(style);

      var container = document.createElement('div');
      container.innerHTML = htmlText;
      shadow.appendChild(container);

      document.body.appendChild(host);
      document.body.style.marginRight = SIDEBAR_WIDTH + 'px';

      return initSidebar(shadow);
    }).catch(function (err) {
      console.error('[ReachAI] Failed to load sidebar:', err);
    });
  }

  function initSidebar(shadow) {
    var $ = function (sel) { return shadow.querySelector(sel); };
    var $$ = function (sel) { return shadow.querySelectorAll(sel); };

    var pillEl = $('.reach-profile-pill');
    var pillName = $('.reach-pill-name');
    var pillHeadline = $('.reach-pill-headline');
    var messageBox = $('.reach-message-text');
    var charCounter = $('.reach-char-count');
    var toneButtons = $$('.reach-tone-btn');
    var regenBtn = $('.reach-regen-btn');
    var copyBtn = $('.reach-copy-btn');
    var saveBtn = $('.reach-save-btn');
    var insertBtn = $('.reach-insert-btn');
    var loader = $('.reach-loader');
    var errorBox = $('.reach-error');
    var manualInput = $('.reach-manual-input');
    var manualArea = $('.reach-manual-textarea');
    var manualApply = $('.reach-manual-apply');
    var closeBtn = $('.reach-close-btn');
    var proBadge = $('.reach-pro-badge');
    var msgBoxWrap = $('.reach-message-box');
    var toastEl = $('.reach-toast');
    var onboardingEl = $('.reach-onboarding');
    var mainEl = $('.reach-main');
    var dismissBtn = $('.reach-onboarding-dismiss');
    var footerUsage = $('.reach-footer-usage');

    var currentTone = 'professional';
    var currentProfile = null;
    var currentMessage = '';

    // ── Onboarding check ──
    return new Promise(function (resolve) {
      chrome.storage.sync.get({ reachOnboardingDone: false }, function (s) {
        if (!s.reachOnboardingDone && onboardingEl && mainEl) {
          onboardingEl.style.display = 'flex';
          mainEl.style.display = 'none';
          dismissBtn.addEventListener('click', function () {
            chrome.storage.sync.set({ reachOnboardingDone: true });
            onboardingEl.style.display = 'none';
            mainEl.style.display = 'flex';
            startScraping();
          });
        } else {
          if (onboardingEl) onboardingEl.style.display = 'none';
          if (mainEl) mainEl.style.display = 'flex';
          startScraping();
        }
        resolve();
      });
    });

    function startScraping() {
      pillName.textContent = 'Scanning profile\u2026';
      pillHeadline.textContent = 'Please wait';

      scrapeWithRetries().then(function (profile) {
        currentProfile = profile;

        if (profile.complete) {
          pillName.textContent = profile.name;
          pillHeadline.textContent = profile.headline || profile.currentRole || 'LinkedIn User';
          if (pillEl) pillEl.classList.add('reach-pill-ready');
          manualInput.style.display = 'none';
        } else {
          pillName.textContent = 'Profile not detected';
          pillHeadline.textContent = 'Enter details manually below';
          manualInput.style.display = 'block';
        }

        chrome.storage.sync.get({ plan: 'free', defaultTone: 'professional' }, function (s) {
          currentTone = s.defaultTone || 'professional';
          highlightTone(currentTone);

          if (s.plan === 'pro' && proBadge) proBadge.style.display = 'inline';

          toneButtons.forEach(function (btn) {
            if (s.plan === 'free' && btn.dataset.tone !== 'professional') {
              btn.classList.add('reach-tone-locked');
            }
          });

          if (profile.complete) requestMessage(currentProfile, currentTone);
        });

        updateUsageDisplay();
      });
    }

    // ── Toast ──
    function showToast(msg, type) {
      if (!toastEl) return;
      toastEl.textContent = msg;
      toastEl.className = 'reach-toast reach-toast-' + (type || 'info');
      toastEl.style.display = 'block';
      setTimeout(function () { toastEl.style.display = 'none'; }, 2500);
    }

    // ── Usage display ──
    function updateUsageDisplay() {
      chrome.runtime.sendMessage({ type: 'CHECK_USAGE' }, function (resp) {
        if (!resp || !footerUsage) return;
        var limit = resp.remaining === Infinity ? '\u221E' : (resp.used + resp.remaining);
        footerUsage.textContent = resp.used + '/' + limit + ' messages';
      });
    }

    function highlightTone(tone) {
      toneButtons.forEach(function (btn) {
        btn.classList.toggle('reach-tone-active', btn.dataset.tone === tone);
      });
    }

    function showLoading(show) {
      loader.style.display = show ? 'flex' : 'none';
      messageBox.style.display = show ? 'none' : 'block';
      if (msgBoxWrap) msgBoxWrap.classList.remove('reach-msg-ready');
    }

    function showError(msg) {
      errorBox.textContent = msg;
      errorBox.style.display = msg ? 'block' : 'none';
    }

    function updateCharCount() {
      var len = currentMessage.length;
      charCounter.textContent = len + '/280';
      charCounter.className = 'reach-char-count' +
        (len > 280 ? ' reach-char-over' : '') +
        (len > 0 && len <= 280 ? ' reach-char-good' : '');
    }

    function requestMessage(profileData, tone) {
      showLoading(true);
      showError('');
      chrome.runtime.sendMessage(
        { type: 'GENERATE_MESSAGE', profile: profileData, tone: tone },
        function (resp) {
          showLoading(false);
          if (chrome.runtime.lastError) {
            showError('Extension error. Try reloading the page.');
            return;
          }
          if (!resp) {
            showError('No response from extension. Try reloading.');
            return;
          }
          if (resp.error) {
            showError(resp.error);
            return;
          }
          currentMessage = resp.message || '';
          messageBox.textContent = currentMessage;
          if (msgBoxWrap) msgBoxWrap.classList.add('reach-msg-ready');
          updateCharCount();
          updateUsageDisplay();
        }
      );
    }

    function flashButton(btn, text, className) {
      var original = btn.textContent;
      btn.textContent = text;
      if (className) btn.classList.add(className);
      setTimeout(function () {
        btn.textContent = original;
        if (className) btn.classList.remove(className);
      }, 1800);
    }

    // ── Tone buttons ──
    toneButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (btn.classList.contains('reach-tone-locked')) {
          showToast('Upgrade to Pro to unlock all tones', 'info');
          return;
        }
        currentTone = btn.dataset.tone;
        highlightTone(currentTone);
        if (currentProfile && currentProfile.complete) {
          requestMessage(currentProfile, currentTone);
        } else {
          showError('No profile data. Enter context manually below.');
        }
      });
    });

    // ── Regenerate ──
    regenBtn.addEventListener('click', function () {
      if (currentProfile && currentProfile.complete) {
        requestMessage(currentProfile, currentTone);
      } else {
        showError('No profile data. Enter context manually below.');
      }
    });

    // ── Copy ──
    copyBtn.addEventListener('click', function () {
      if (!currentMessage) return;
      navigator.clipboard.writeText(currentMessage).then(function () {
        flashButton(copyBtn, '\u2713 Copied!', 'reach-btn-success');
        showToast('Message copied to clipboard', 'success');
      });
    });

    // ── Save ──
    saveBtn.addEventListener('click', function () {
      if (!currentMessage) return;
      chrome.runtime.sendMessage(
        { type: 'SAVE_MESSAGE', profileName: currentProfile.name || 'Unknown', message: currentMessage },
        function () {
          flashButton(saveBtn, '\u2713 Saved!', 'reach-btn-success');
        }
      );
    });

    // ── Insert (with smart fallback) ──
    insertBtn.addEventListener('click', function () {
      if (!currentMessage) return;

      var textarea =
        document.querySelector('.msg-form__contenteditable[contenteditable="true"]') ||
        document.querySelector('div[role="textbox"][contenteditable="true"]') ||
        document.querySelector('.msg-form__msg-content-container textarea') ||
        document.querySelector('.msg-form__contenteditable') ||
        document.querySelector('[data-artdeco-is-focused] [contenteditable="true"]');

      if (!textarea) {
        navigator.clipboard.writeText(currentMessage).then(function () {
          flashButton(insertBtn, '\u2713 Copied!', 'reach-btn-success');
          showToast('No message box found — copied to clipboard instead. Paste with Ctrl+V.', 'info');
        });
        return;
      }

      textarea.focus();
      if (textarea.tagName === 'TEXTAREA' || textarea.tagName === 'INPUT') {
        textarea.value = currentMessage;
        textarea.dispatchEvent(new Event('input', { bubbles: true }));
      } else {
        textarea.innerHTML = '<p>' + escapeHtml(currentMessage) + '</p>';
        textarea.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText' }));
      }
      flashButton(insertBtn, '\u2713 Inserted!', 'reach-btn-success');
    });

    // ── Manual input ──
    if (manualApply) {
      manualApply.addEventListener('click', function () {
        var text = manualArea.value.trim();
        if (!text) return;
        currentProfile = {
          name: 'Manual Entry', headline: '', currentRole: '', company: '',
          about: text, experiences: [], skills: [], complete: true
        };
        pillName.textContent = 'Manual Entry';
        pillHeadline.textContent = text.slice(0, 50) + (text.length > 50 ? '\u2026' : '');
        requestMessage(currentProfile, currentTone);
      });
    }

    if (closeBtn) {
      closeBtn.addEventListener('click', removeSidebar);
    }
  }

  // ── Navigation detection ──
  function checkForNavigation() {
    var url = window.location.href.split('?')[0];
    if (url === lastUrl) return;
    lastUrl = url;

    if (!isProfilePage()) { removeSidebar(); return; }

    removeSidebar();
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(function () {
      isBlacklisted().then(function (blocked) {
        if (blocked) { removeSidebar(); return; }
        injectSidebar();
      });
    }, INJECT_DELAY_MS);
  }

  setInterval(checkForNavigation, 1200);

  var _pushState = history.pushState;
  history.pushState = function () {
    _pushState.apply(history, arguments);
    setTimeout(checkForNavigation, 100);
  };
  window.addEventListener('popstate', function () {
    setTimeout(checkForNavigation, 100);
  });

  checkForNavigation();
})();
