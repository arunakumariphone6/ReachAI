# Chrome Web Store Submission Checklist

## Before You Submit

- [ ] Register at [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole/)
- [ ] Pay the one-time $5 developer registration fee
- [ ] Have a Gmail/Google account for the developer account

## Step-by-Step Submission

### 1. Create the ZIP
Zip the entire `ReachAI` folder. The `manifest.json` must be at the root of the zip.
**Exclude**: `STORE_LISTING.md`, `landing/`, `screenshots/README.md`, `*.md` files (optional)

### 2. Upload to Dashboard
- Go to [Developer Dashboard](https://chrome.google.com/webstore/devconsole/)
- Click **New Item** → Upload your zip

### 3. Store Listing Info

**Name:** ReachAI – LinkedIn Outreach Assistant

**Summary (132 chars max):**
AI-powered LinkedIn outreach. Scrape any profile, generate personalized messages in one click. Save hours on prospecting.

**Description:**
```
ReachAI automatically reads LinkedIn profiles and generates hyper-personalized outreach messages using AI.

HOW IT WORKS:
1. Visit any LinkedIn profile
2. ReachAI appears as a sidebar with the person's details
3. Choose a tone (Professional, Casual, or Witty)
4. Copy the AI-generated message and send

FEATURES:
• Auto-scrapes name, headline, role, company, about, experience, skills
• GPT-4o powered message generation (max 280 characters)
• Three tones: Professional, Casual, Witty
• One-click Copy, Save, or Insert into LinkedIn messages
• Works on English, Spanish, and Portuguese profiles
• Your API key never leaves your browser (stored in chrome.storage.sync)
• Shadow DOM sidebar — never breaks LinkedIn's layout
• Manual fallback if scraping fails

FREE TIER:
• 20 messages/month
• Professional tone

PRO TIER ($19/mo):
• Unlimited messages
• All 3 tones
• Custom AI prompt
• Export saved messages as CSV

PRIVACY:
• We do NOT store your data on any server
• Your OpenAI API key is only sent to api.openai.com
• Profile data is processed in-memory and never persisted
• No analytics, no tracking, no cookies
```

**Category:** Productivity

**Language:** English

### 4. Graphics Assets Needed

| Asset | Size | Description |
|-------|------|-------------|
| Icon | 128x128 PNG | Already at `icons/icon128.png` |
| Small promo tile | 440x280 PNG | Sidebar screenshot with blue overlay + logo |
| Marquee promo | 1400x560 PNG | Wide banner: "AI Outreach for LinkedIn" |
| Screenshots | 1280x800 or 640x400 | See `screenshots/README.md` for 5 screenshots |

### 5. Privacy Tab

**Single purpose:** Generate personalized LinkedIn outreach messages using AI

**Permissions justification:**
- `activeTab`: Detect LinkedIn profile pages and inject sidebar
- `storage`: Save API key, preferences, and messages locally
- `scripting`: Inject content scripts on LinkedIn
- Host `linkedin.com`: Run on LinkedIn profile pages
- Host `api.openai.com`: Send prompts to OpenAI for message generation

**Data use disclosure:**
- [x] Personally identifiable information: NO
- [x] Health information: NO
- [x] Financial information: NO
- [x] Authentication information: NO (API key is for OpenAI, not user auth)
- [x] Personal communications: NO
- [x] Location: NO
- [x] Web history: NO
- [x] User activity: NO

**Privacy policy URL:** Host `PRIVACY.md` as a webpage (GitHub Pages, Notion, or your domain)

### 6. Submit for Review
- Review typically takes 1-3 business days
- If rejected, you'll get specific feedback to fix

## After Approval

- [ ] Share the Chrome Web Store link
- [ ] Set up the landing page (see `landing/index.html`)
- [ ] Create LemonSqueezy product for Pro tier
- [ ] Deploy the Cloudflare Worker for license validation
- [ ] Announce on LinkedIn, Twitter, Product Hunt

## Launch Playbook (First Week)

**Day 1:** Publish extension + landing page
**Day 2:** Post on LinkedIn "I built an AI tool for LinkedIn outreach"
**Day 3:** Submit to Product Hunt
**Day 4:** Post in relevant Reddit communities (r/SaaS, r/Entrepreneur)
**Day 5:** Cold DM 20 LinkedIn power users offering free Pro for feedback
**Day 7:** Collect testimonials, update store listing

---

Copyright (c) 2026 Aruankumar Tavva. All rights reserved.
