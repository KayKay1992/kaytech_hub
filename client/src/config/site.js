// Single source of truth for the public site URL on the client (canonical
// tags, Open Graph URLs/images, internal-link detection). Override per
// environment with VITE_SITE_URL in client/.env; defaults to production.
export const SITE_URL = (import.meta.env.VITE_SITE_URL || 'https://kaytech.lt').trim().replace(/\/+$/, '');

export const SITE_HOST = (() => {
  try { return new URL(SITE_URL).host; } catch { return 'kaytech.lt'; }
})();
