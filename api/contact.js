// Vercel serverless function: receives the contact form and forwards it to Google Sheets.
// The Apps Script URL and the shared secret live only in environment variables
// (SHEET_SCRIPT_URL, SHEET_SECRET) and never reach the browser.

const LIMITS = { name: 100, email: 254, message: 5000 };
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MIN_FILL_MS = 3000; // humans need at least a few seconds to fill the form

// Best-effort rate limit (per server instance): 5 messages / 10 minutes / IP
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const hits = new Map();

function rateLimited(ip) {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < WINDOW_MS);
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) {
    for (const [key, times] of hits) {
      if (!times.some((t) => now - t < WINDOW_MS)) hits.delete(key);
    }
  }
  return list.length > MAX_PER_WINDOW;
}

function originAllowed(req) {
  const origin = req.headers.origin;
  if (!origin) return false;
  let originHost;
  try {
    originHost = new URL(origin).host;
  } catch {
    return false;
  }
  const extra = (process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => {
      try { return new URL(s).host; } catch { return s; }
    });
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  return originHost === host || extra.includes(originHost);
}

// Stop spreadsheet formula injection (=, +, -, @ at the start of a cell)
function cleanCell(value) {
  const text = String(value).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim();
  return /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
}

function send(res, status, body) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.status(status).end(JSON.stringify(body));
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return send(res, 405, { ok: false, error: 'method_not_allowed' });
  }

  if (!originAllowed(req)) {
    return send(res, 403, { ok: false, error: 'forbidden' });
  }

  const contentType = String(req.headers['content-type'] || '');
  if (!contentType.includes('application/json')) {
    return send(res, 415, { ok: false, error: 'unsupported_type' });
  }

  const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown')
    .split(',')[0]
    .trim();
  if (rateLimited(ip)) {
    return send(res, 429, { ok: false, error: 'too_many_requests' });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch { body = null; }
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return send(res, 400, { ok: false, error: 'bad_request' });
  }

  // Honeypot: real users never see or fill this field. Pretend success for bots.
  if (body.website) {
    return send(res, 200, { ok: true });
  }

  const elapsed = Number(body.elapsed);
  if (!Number.isFinite(elapsed) || elapsed < MIN_FILL_MS) {
    return send(res, 200, { ok: true });
  }

  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim() : '';
  const message = typeof body.message === 'string' ? body.message.trim() : '';

  if (
    !name || !email || !message ||
    name.length > LIMITS.name ||
    email.length > LIMITS.email ||
    message.length > LIMITS.message ||
    !EMAIL_RE.test(email)
  ) {
    return send(res, 400, { ok: false, error: 'invalid_fields' });
  }

  const scriptUrl = process.env.SHEET_SCRIPT_URL;
  const secret = process.env.SHEET_SECRET;
  if (!scriptUrl || !secret) {
    console.error('Contact form is not configured: SHEET_SCRIPT_URL or SHEET_SECRET is missing');
    return send(res, 500, { ok: false, error: 'not_configured' });
  }

  const params = new URLSearchParams({
    secret,
    name: cleanCell(name),
    email: cleanCell(email),
    message: cleanCell(message),
  });

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    const response = await fetch(scriptUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params.toString(),
      redirect: 'follow',
      signal: controller.signal,
    });
    clearTimeout(timer);

    const text = await response.text();
    let result = null;
    try { result = JSON.parse(text); } catch { /* not JSON */ }

    if (!response.ok || !result || result.result !== 'success') {
      console.error('Sheet script rejected the message', response.status, text.slice(0, 200));
      return send(res, 502, { ok: false, error: 'upstream_failed' });
    }
    return send(res, 200, { ok: true });
  } catch (error) {
    console.error('Sheet script request failed', error && error.message);
    return send(res, 502, { ok: false, error: 'upstream_failed' });
  }
};
