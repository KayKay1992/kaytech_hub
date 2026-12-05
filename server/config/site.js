// Single source of truth for the public site URL on the server. Every email
// link, social-preview og:url and CORS origin derives from this — don't
// hardcode the domain anywhere else.
//
// FRONTEND_URL = the canonical public origin (production: https://kaytech.lt).
const stripSlash = (url) => String(url).trim().replace(/\/+$/, '');

const SITE_URL = stripSlash(process.env.FRONTEND_URL || 'https://kaytech.lt');

// Browser origins allowed to call the API: the canonical origin, its www
// twin (www.kaytech.lt redirects to the apex, but allow it in case a request
// lands before the redirect), the old Vercel URL during the domain move,
// anything extra in CORS_ORIGINS (comma-separated), and local dev ports.
const withWwwTwin = (url) => {
  try {
    const u = new URL(url);
    const twin = u.hostname.startsWith('www.') ? u.hostname.slice(4) : `www.${u.hostname}`;
    return [url, `${u.protocol}//${twin}${u.port ? `:${u.port}` : ''}`];
  } catch {
    return [url];
  }
};

const ALLOWED_ORIGINS = [...new Set([
  ...withWwwTwin(SITE_URL),
  'https://kaytech.lt',
  'https://www.kaytech.lt',
  'https://kaytech-hub.vercel.app',
  ...(process.env.CORS_ORIGINS || '').split(',').map((o) => o.trim()).filter(Boolean).map(stripSlash),
  'http://localhost:5173',
  'http://localhost:3000',
])];

module.exports = { SITE_URL, ALLOWED_ORIGINS };
