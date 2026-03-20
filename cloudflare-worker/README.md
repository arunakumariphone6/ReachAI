# ReachAI License Worker

Cloudflare Worker that validates Pro license keys against LemonSqueezy.

## Deploy

1. Install Wrangler CLI:
   ```
   npm install -g wrangler
   ```

2. Login to Cloudflare:
   ```
   wrangler login
   ```

3. Set your LemonSqueezy API key as a secret:
   ```
   wrangler secret put LEMONSQUEEZY_API_KEY
   ```

4. Deploy:
   ```
   wrangler deploy
   ```

5. Update `LICENSE_ENDPOINT` in `background/service-worker.js` with your worker URL:
   ```
   https://reachai-license.<your-subdomain>.workers.dev/validate
   ```

6. For production, set `CORS_ORIGIN` to your extension ID:
   ```
   wrangler secret put CORS_ORIGIN
   # Enter: chrome-extension://<your-extension-id>
   ```
