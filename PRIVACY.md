# ReachAI Privacy Policy

**Last updated:** March 2026

## What Data We Collect

ReachAI processes the following data **locally in your browser**:

| Data                        | Where stored              | Sent externally?                      |
| --------------------------- | ------------------------- | ------------------------------------- |
| OpenAI API key              | `chrome.storage.sync`     | Sent only to `api.openai.com` for message generation |
| LinkedIn profile data       | In-memory only (not persisted) | Sent only to `api.openai.com` as part of the prompt |
| Generated messages          | `chrome.storage.local` (if saved by user) | Never sent externally |
| Tone preference             | `chrome.storage.sync`     | Never sent externally                 |
| License key                 | `chrome.storage.sync`     | Sent to our license validation endpoint only |
| Usage counter               | `chrome.storage.sync`     | Never sent externally                 |
| Custom prompt / signature   | `chrome.storage.sync`     | Sent to `api.openai.com` as part of the prompt |

## What We Do NOT Collect

- We do **not** collect any personally identifiable information (PII).
- We do **not** store LinkedIn profile data on any server.
- We do **not** transmit data to any analytics or tracking service.
- We do **not** use cookies or third-party trackers.
- We do **not** read, store, or access your LinkedIn credentials.
- We do **not** access any LinkedIn page other than the profile page you are actively viewing.

## How Profile Data Is Used

When you visit a LinkedIn profile page, ReachAI reads publicly visible profile elements (name, headline, current role, company, about section, recent experiences, and skills) from the page DOM. This data is:

1. Displayed to you in the sidebar.
2. Sent to OpenAI's API (`api.openai.com`) to generate a personalized outreach message.
3. Immediately discarded from memory when you navigate away.

**No profile data is ever persisted to disk or sent to any other server.**

## OpenAI API Usage

Your OpenAI API key is stored in Chrome's synced storage (`chrome.storage.sync`) and is used exclusively to authenticate requests to `api.openai.com`. We never transmit your API key to any other endpoint. OpenAI's data usage policies apply to the prompts sent: see [OpenAI's API data usage policy](https://openai.com/policies/api-data-usage-policies).

## License Validation

If you activate a Pro license, your license key is sent to our Cloudflare Worker endpoint for validation. This request contains only the license key — no personal data, no profile data, and no browsing history.

## Data Retention

- **Saved messages**: Stored locally via `chrome.storage.local`. You can delete them at any time from the Options page.
- **Settings**: Stored in `chrome.storage.sync`. You can clear them by removing the extension.
- **No server-side storage**: We operate no database or server that stores your data.

## Permissions Explained

| Permission    | Why it's needed                                                        |
| ------------- | ---------------------------------------------------------------------- |
| `activeTab`   | To detect when you're on a LinkedIn profile and inject the sidebar     |
| `storage`     | To save your API key, preferences, and generated messages locally      |
| `scripting`   | To inject content scripts into LinkedIn pages                          |
| Host: `linkedin.com` | To run content scripts on LinkedIn profile pages                |
| Host: `api.openai.com` | To make API calls for message generation from the service worker |

## Children's Privacy

ReachAI is not directed at children under 13 and does not knowingly collect data from children.

## Changes to This Policy

We may update this privacy policy from time to time. Changes will be reflected in the "Last updated" date above.

## Contact

For privacy questions, contact: **privacy@reachai.app**

---

Copyright (c) 2026 Aruankumar Tavva. All rights reserved.
