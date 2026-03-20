/**
 * ReachAI – License Validation Worker
 * Copyright (c) 2026 Aruankumar Tavva. All rights reserved.
 * Deploy to Cloudflare Workers. See README.md for setup.
 */

const LEMON_API = 'https://api.lemonsqueezy.com/v1/licenses/validate';

function corsHeaders(origin) {
  return {
    'Access-Control-Allow-Origin': origin || '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400'
  };
}

function jsonResponse(body, status, origin) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...corsHeaders(origin) }
  });
}

export default {
  async fetch(request, env) {
    const origin = env.CORS_ORIGIN || '*';

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }

    if (request.method !== 'POST') {
      return jsonResponse({ error: 'Method not allowed' }, 405, origin);
    }

    let body;
    try { body = await request.json(); }
    catch { return jsonResponse({ error: 'Invalid JSON body' }, 400, origin); }

    const licenseKey = (body.licenseKey || '').trim();
    if (!licenseKey) {
      return jsonResponse({ valid: false, error: 'Missing license key' }, 400, origin);
    }

    try {
      const resp = await fetch(LEMON_API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ license_key: licenseKey })
      });

      const data = await resp.json();

      if (data.valid || data.license_key?.status === 'active') {
        return jsonResponse({
          valid: true,
          customerName: data.meta?.customer_name || '',
          expiresAt: data.license_key?.expires_at || null
        }, 200, origin);
      }

      return jsonResponse({
        valid: false,
        error: data.error || 'License key is not active'
      }, 200, origin);

    } catch (err) {
      return jsonResponse({
        valid: false,
        error: 'License server unavailable. Try again later.'
      }, 502, origin);
    }
  }
};
