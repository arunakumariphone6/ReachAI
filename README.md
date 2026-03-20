# ReachAI – LinkedIn Outreach Assistant

A Chrome Extension (Manifest V3) that injects an AI-powered sidebar into LinkedIn profiles to generate hyper-personalized outreach messages using GPT-4o.

**Total bundle: 68KB** | Vanilla JS | Zero frameworks | Shadow DOM isolated

## Features

- **Auto-scrape** LinkedIn profile data (name, headline, role, company, about, experiences, skills)
- **AI-generated** outreach messages with three tone options (Casual, Professional, Witty)
- **One-click actions**: Copy to clipboard, Save for later, Insert directly into LinkedIn message box
- **Smart fallback**: If Insert fails (no Premium/no message box open), auto-copies to clipboard with a notification
- **Shadow DOM** injection — never breaks LinkedIn's existing layout
- **Closed Shadow DOM** — LinkedIn cannot inspect or interfere with ReachAI's UI
- **Multi-language** support (English, Spanish, Portuguese profile pages)
- **Privacy-first** — your API key stays in `chrome.storage.sync`, never leaves your browser except to call OpenAI
- **Input sanitization** — all profile data is sanitized before API calls (XSS protection)
- **Content Security Policy** — `script-src 'self'; object-src 'none'` enforced
- **Onboarding** — first-time users see a 3-step welcome screen
- **Toast notifications** — visual feedback for Copy, Insert, and errors
- **Graceful fallback** — if scraping fails, a manual input field lets you type context
- **Monetisation built in** — Free (20/month, 1 tone) and Pro (unlimited, all tones, custom prompts, CSV export)

## Quick Start (Load Unpacked)

1. Clone or download this repository.
2. Open Chrome → `chrome://extensions/`.
3. Enable **Developer mode** (toggle in the top-right corner).
4. Click **Load unpacked** → select the `ReachAI` folder.
5. Click the ReachAI icon → enter your OpenAI API key.
6. Visit any LinkedIn profile — the sidebar appears automatically.

## Getting an OpenAI API Key

1. Go to [platform.openai.com/api-keys](https://platform.openai.com/api-keys).
2. Create a new secret key and add $5 credit (pay-as-you-go).
3. Copy the key (starts with `sk-`) and paste it into the ReachAI popup.

## File Structure

```
ReachAI/
├── manifest.json           # MV3 manifest with CSP
├── background/
│   └── service-worker.js   # OpenAI API, usage tracking, license validation
├── content/
│   ├── injector.js         # Shadow DOM injection, onboarding, toast UX
│   ├── scraper.js          # Multi-strategy LinkedIn scraper
│   ├── sidebar.html        # Sidebar UI template
│   └── sidebar.css         # Scoped sidebar styles
├── popup/
│   ├── popup.html/js/css   # Extension popup (API key, settings, saved msgs)
├── options/
│   ├── options.html/js/css # Advanced settings page
├── icons/
│   └── icon{16,48,128}.png
├── cloudflare-worker/      # License validation serverless worker
│   ├── worker.js
│   ├── wrangler.toml
│   └── README.md
├── landing/
│   └── index.html          # Marketing landing page
├── screenshots/
│   └── README.md
├── STORE_LISTING.md        # Chrome Web Store submission checklist
├── PRIVACY.md              # Privacy policy for store review
└── README.md
```

## Rollout to Users

### Step 1: Chrome Web Store ($5 one-time fee)

See `STORE_LISTING.md` for the complete checklist. Summary:
1. Zip the extension folder (exclude `landing/`, `cloudflare-worker/`, markdown files)
2. Upload to [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole/)
3. Fill store listing (copy/paste from `STORE_LISTING.md`)
4. Submit for review (1-3 business days)

### Step 2: Set Up Payments (LemonSqueezy)

1. Create a [LemonSqueezy](https://lemonsqueezy.com) account
2. Create a product: "ReachAI Pro" at $19/month (recurring)
3. On the product page, enable License Keys
4. Copy your API key from LemonSqueezy → Settings → API

### Step 3: Deploy License Worker

```bash
cd cloudflare-worker
npm install -g wrangler
wrangler login
wrangler secret put LEMONSQUEEZY_API_KEY
wrangler deploy
```

Update `LICENSE_ENDPOINT` in `background/service-worker.js` with your worker URL.

### Step 4: Launch

1. **Landing page**: Deploy `landing/index.html` (GitHub Pages, Vercel, Netlify)
2. **LinkedIn post**: "I built an AI tool that writes personalized outreach in 5 seconds"
3. **Product Hunt**: Submit at producthunt.com
4. **Reddit**: r/SaaS, r/Entrepreneur, r/startups
5. **Cold DM**: Message 20 LinkedIn power users, offer free Pro for feedback

## Security

| Protection | Implementation |
|---|---|
| API key storage | `chrome.storage.sync` only — never in localStorage, never logged |
| Content Security Policy | `script-src 'self'; object-src 'none'; base-uri 'none'` |
| Shadow DOM | Closed mode — host page cannot access sidebar internals |
| Input sanitization | All profile fields stripped of HTML entities, truncated to 600 chars |
| Tone validation | Whitelist check before API calls |
| No inline scripts | All JS in separate files, no `eval()`, no `innerHTML` with user data |
| CORS on Worker | Lock to `chrome-extension://<your-id>` in production |

## Monetisation

| Feature            | Free       | Pro ($19/mo) |
| ------------------ | ---------- | ------------ |
| Messages/month     | 20         | Unlimited    |
| Tones              | Professional only | All 3 |
| Custom prompt      | No         | Yes          |
| CSV export         | No         | Yes          |

## Tech Stack

- Vanilla JavaScript + CSS (zero frameworks, 68KB total)
- Chrome Extension Manifest V3
- Shadow DOM for sidebar isolation
- OpenAI GPT-4o API
- Cloudflare Workers for license validation
- LemonSqueezy for payments

## License

Copyright (c) 2026 Aruankumar Tavva. All rights reserved.

This software is proprietary. Unauthorized copying, distribution, or modification is strictly prohibited.
