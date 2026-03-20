/**
 * ReachAI – Service Worker
 * Copyright (c) 2026 Aruankumar Tavva. All rights reserved.
 */
const OPENAI_API_URL = 'https://api.openai.com/v1/chat/completions';
const LICENSE_ENDPOINT = 'https://reachai-license.your-worker.workers.dev/validate';
const MAX_FIELD_LEN = 600;

function sanitize(str) {
  if (typeof str !== 'string') return '';
  return str.replace(/[<>"'&]/g, '').slice(0, MAX_FIELD_LEN).trim();
}

function sanitizeProfile(p) {
  if (!p || typeof p !== 'object') return null;
  return {
    name: sanitize(p.name),
    headline: sanitize(p.headline),
    currentRole: sanitize(p.currentRole),
    company: sanitize(p.company),
    about: sanitize(p.about),
    experiences: Array.isArray(p.experiences) ? p.experiences.map(sanitize).slice(0, 5) : [],
    skills: Array.isArray(p.skills) ? p.skills.map(sanitize).slice(0, 10) : [],
    complete: !!p.complete
  };
}

const DEFAULT_SYSTEM_PROMPT =
  'You are an expert at writing hyper-personalized LinkedIn outreach messages. ' +
  'Write a message that references specific details from this profile, sounds human, and has one clear ask. ' +
  'Max 280 characters. No emojis. Tone: {tone}';

function buildSystemPrompt(tone, customPrompt, signature) {
  let prompt = customPrompt || DEFAULT_SYSTEM_PROMPT;
  prompt = prompt.replace('{tone}', tone);
  if (signature) {
    prompt += `\n\nAlways end the message with this signature on a new line: "${signature}"`;
  }
  return prompt;
}

function buildUserPrompt(profile) {
  const parts = [`Full Name: ${profile.name || 'Unknown'}`];
  if (profile.headline) parts.push(`Headline: ${profile.headline}`);
  if (profile.currentRole) parts.push(`Current Role: ${profile.currentRole}`);
  if (profile.company) parts.push(`Company: ${profile.company}`);
  if (profile.about) parts.push(`About: ${profile.about}`);
  if (profile.experiences && profile.experiences.length) {
    parts.push('Recent Experience:');
    profile.experiences.forEach((exp, i) => parts.push(`  ${i + 1}. ${exp}`));
  }
  if (profile.skills && profile.skills.length) {
    parts.push(`Top Skills: ${profile.skills.join(', ')}`);
  }
  return `Write a personalized outreach message for this LinkedIn profile:\n\n${parts.join('\n')}`;
}

async function getSettings() {
  return new Promise((resolve) => {
    chrome.storage.sync.get(
      {
        apiKey: '',
        plan: 'free',
        messagesThisMonth: 0,
        monthKey: '',
        licenseKey: '',
        defaultTone: 'professional',
        customPrompt: '',
        signature: '',
        blacklist: []
      },
      resolve
    );
  });
}

function currentMonthKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

async function incrementUsage() {
  const settings = await getSettings();
  const mk = currentMonthKey();
  const count = settings.monthKey === mk ? settings.messagesThisMonth + 1 : 1;
  await chrome.storage.sync.set({ messagesThisMonth: count, monthKey: mk });
  return count;
}

async function checkUsageAllowed() {
  const settings = await getSettings();
  const mk = currentMonthKey();
  const count = settings.monthKey === mk ? settings.messagesThisMonth : 0;
  if (settings.plan === 'pro') return { allowed: true, remaining: Infinity, used: count };
  const limit = 20;
  return { allowed: count < limit, remaining: limit - count, used: count };
}

async function generateMessage(rawProfile, tone) {
  var profile = sanitizeProfile(rawProfile);
  if (!profile || !profile.name) {
    return { error: 'No profile data to generate from. Scrape a profile or enter context manually.' };
  }
  tone = ['casual', 'professional', 'witty'].includes(tone) ? tone : 'professional';

  const settings = await getSettings();

  if (!settings.apiKey) {
    return { error: 'No API key configured. Click the ReachAI icon to add your OpenAI key.' };
  }

  const usage = await checkUsageAllowed();
  if (!usage.allowed) {
    return { error: 'Monthly limit reached (20/20). Upgrade to Pro for unlimited messages.' };
  }

  if (settings.plan === 'free' && tone !== 'professional') {
    return { error: 'Casual and Witty tones require Pro. Upgrade to unlock all tones.' };
  }

  const systemPrompt = buildSystemPrompt(tone, settings.customPrompt, settings.signature);
  const userPrompt = buildUserPrompt(profile);

  try {
    const resp = await fetch(OPENAI_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${settings.apiKey}`
      },
      body: JSON.stringify({
        model: 'gpt-4o',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        max_tokens: 150,
        temperature: 0.85
      })
    });

    if (resp.status === 429) {
      let wait = 30;
      try {
        const body = await resp.json();
        const retryHeader = resp.headers.get('retry-after');
        if (retryHeader) wait = parseInt(retryHeader, 10) || 30;
        else if (body?.error?.message) {
          const match = body.error.message.match(/(\d+)s/);
          if (match) wait = parseInt(match[1], 10);
        }
      } catch (_) { /* use default */ }
      return { error: `Rate limited by OpenAI. Try again in ${wait} seconds.` };
    }

    if (!resp.ok) {
      const errBody = await resp.text();
      return { error: `OpenAI API error (${resp.status}): ${errBody.slice(0, 120)}` };
    }

    const data = await resp.json();
    const message = data.choices?.[0]?.message?.content?.trim() || '';

    if (!message) {
      return { error: 'Empty response from OpenAI. Please try again.' };
    }

    await incrementUsage();
    return { message, usage: await checkUsageAllowed() };
  } catch (err) {
    return { error: `Network error: ${err.message}` };
  }
}

async function validateLicense(key) {
  try {
    const resp = await fetch(LICENSE_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ licenseKey: key })
    });

    if (!resp.ok) return { valid: false };

    const data = await resp.json();
    return { valid: !!data.valid };
  } catch {
    return { valid: false, error: 'Could not reach license server.' };
  }
}

async function saveMessage(profileName, messageText) {
  const { savedMessages = [] } = await chrome.storage.local.get('savedMessages');
  savedMessages.unshift({
    profileName,
    message: messageText,
    timestamp: Date.now()
  });
  if (savedMessages.length > 100) savedMessages.length = 100;
  await chrome.storage.local.set({ savedMessages });
}

async function getSavedMessages(limit = 10) {
  const { savedMessages = [] } = await chrome.storage.local.get('savedMessages');
  return savedMessages.slice(0, limit);
}

async function exportMessagesCSV() {
  const { savedMessages = [] } = await chrome.storage.local.get('savedMessages');
  if (!savedMessages.length) return { csv: '' };
  const header = 'Profile,Message,Date';
  const rows = savedMessages.map((m) => {
    const date = new Date(m.timestamp).toISOString();
    const prof = `"${(m.profileName || '').replace(/"/g, '""')}"`;
    const msg = `"${(m.message || '').replace(/"/g, '""')}"`;
    return `${prof},${msg},${date}`;
  });
  return { csv: [header, ...rows].join('\n') };
}

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg.type === 'GENERATE_MESSAGE') {
    generateMessage(msg.profile, msg.tone).then(sendResponse);
    return true;
  }

  if (msg.type === 'SAVE_MESSAGE') {
    saveMessage(msg.profileName, msg.message).then(() => sendResponse({ ok: true }));
    return true;
  }

  if (msg.type === 'GET_SAVED') {
    getSavedMessages(msg.limit || 10).then((msgs) => sendResponse({ messages: msgs }));
    return true;
  }

  if (msg.type === 'EXPORT_CSV') {
    exportMessagesCSV().then(sendResponse);
    return true;
  }

  if (msg.type === 'CHECK_USAGE') {
    checkUsageAllowed().then(sendResponse);
    return true;
  }

  if (msg.type === 'VALIDATE_LICENSE') {
    validateLicense(msg.licenseKey).then(sendResponse);
    return true;
  }

  if (msg.type === 'GET_SETTINGS') {
    getSettings().then(sendResponse);
    return true;
  }

  return false;
});
