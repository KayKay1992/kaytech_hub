// GA4 lead tracking, installed directly with gtag.js (no Google Tag Manager).
// client/index.html loads gtag.js once and configures both the Google Ads tag
// and the GA4 property; this helper sends events through that same gtag.
//
// Call ONLY after a successful action, and NEVER put personal data in params
// (no names, emails, phone numbers, messages): only fixed labels, slugs and
// paths. Does nothing if gtag is missing (blocked by an ad blocker,
// prerender, tests), and never throws.

// Must match the gtag('config', ...) GA4 ID in client/index.html (a static
// file, so the value is duplicated there; keep the two identical).
export const GA4_MEASUREMENT_ID = 'G-MXDTRN95D1';

// send_to keeps these events in GA4 only, not the Google Ads tag.
export function trackEvent(name, params = {}) {
  try {
    if (typeof window === 'undefined' || typeof window.gtag !== 'function') return;
    window.gtag('event', name, { ...params, send_to: GA4_MEASUREMENT_ID });
  } catch {
    // Analytics must never break the page.
  }
}

// "Full Stack Web Development" -> "full-stack-web-development". Courses have
// no slug field (routes use the Mongo id), so the title is slugified to give
// GA4 a readable, non-personal course label.
export function toSlug(text) {
  return String(text || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}
