// Crawler prerendering (search engines + social link previews).
//
// Crawlers either don't run JS (WhatsApp, Facebook, X…) or run it on a tight
// budget (Googlebot) — and the SPA's content depends on browser calls to
// this API, which can be slow on a cold start. So crawlers get a complete,
// server-rendered HTML page instead (built in utils/prerenderPages.js).
// Real visitors always get the normal React SPA.
//
// Two entry points share one renderer + cache:
//   1. prerenderHandler — GET /prerender/<path>. Production path: the React
//      app is on Vercel, and client/vercel.json proxies crawler user agents
//      for public pages here.
//   2. socialPreviewMiddleware — for single-server deployments where this
//      Express app also serves client/dist: intercepts crawler GETs to
//      public pages before the SPA fallback.
//
// No IP rate limiter on purpose: behind Vercel's proxy every crawler request
// arrives from a handful of Vercel IPs, so a per-IP limit would throttle
// Googlebot itself. The in-memory cache below keeps DB load flat instead.
const { renderPage, isPrerenderablePath } = require('../utils/prerenderPages');

const SOCIAL_CRAWLERS = [
  /facebookexternalhit/i, /Facebot/i, /Twitterbot/i, /LinkedInBot/i, /WhatsApp/i,
  /TelegramBot/i, /Slackbot/i, /Discordbot/i, /Pinterest/i, /SkypeUriPreview/i,
];

const SEARCH_CRAWLERS = [
  /Googlebot/i, /Google-InspectionTool/i, /GoogleOther/i, /AdsBot-Google/i, /Mediapartners-Google/i,
  /Storebot-Google/i, /Google-Extended/i, /bingbot/i, /BingPreview/i, /DuckDuckBot/i, /YandexBot/i,
  /Baiduspider/i, /Applebot/i, /Slurp/i,
];

const isSocialCrawler = (userAgent) => Boolean(userAgent) && SOCIAL_CRAWLERS.some((p) => p.test(userAgent));
const isCrawler = (userAgent) => Boolean(userAgent)
  && (SOCIAL_CRAWLERS.some((p) => p.test(userAgent)) || SEARCH_CRAWLERS.some((p) => p.test(userAgent)));

// ── Short in-memory cache (per server instance) ─────────────────────────────
const CACHE_TTL_MS = 5 * 60 * 1000;
const CACHE_MAX_ENTRIES = 500;
const cache = new Map();

async function renderCached(pathname) {
  const key = pathname === '/' ? '/' : pathname.replace(/\/+$/, '').toLowerCase();
  const hit = cache.get(key);
  if (hit && hit.expires > Date.now()) return hit.page;

  const page = await renderPage(key);
  if (page) {
    if (cache.size >= CACHE_MAX_ENTRIES) cache.delete(cache.keys().next().value);
    cache.set(key, { page, expires: Date.now() + CACHE_TTL_MS });
  }
  return page;
}

const sendPage = (res, page) => {
  res.status(page.status);
  res.set('Content-Type', 'text/html; charset=utf-8');
  if (page.status === 200) {
    // Lets Vercel's CDN serve a cached copy (and a stale one while it
    // refetches) so a cold API start rarely reaches the crawler.
    res.set('Cache-Control', 'public, max-age=300, s-maxage=600, stale-while-revalidate=86400');
  } else {
    res.set('Cache-Control', 'public, max-age=60');
    res.set('X-Robots-Tag', 'noindex');
  }
  return res.send(page.html);
};

// GET /prerender/* — path after /prerender is the public page path.
const prerenderHandler = async (req, res) => {
  const pathname = req.path.replace(/^\/prerender/, '') || '/';
  try {
    const page = await renderCached(pathname);
    if (!page) return res.status(404).type('text/plain').send('Not a prerenderable page');
    return sendPage(res, page);
  } catch (err) {
    console.error('Prerender failed for', pathname, err.message);
    // 503 tells crawlers "temporary — come back", rather than indexing an error page.
    res.set('Retry-After', '120');
    return res.status(503).type('text/plain').send('Temporarily unavailable');
  }
};

// Single-server mode: crawler GET to a public page → prerendered HTML.
const socialPreviewMiddleware = async (req, res, next) => {
  if (req.method !== 'GET') return next();
  if (!isCrawler(req.headers['user-agent'])) return next();
  if (!isPrerenderablePath(req.path)) return next();
  try {
    const page = await renderCached(req.path);
    return page ? sendPage(res, page) : next();
  } catch (err) {
    // A lookup hiccup shouldn't break the page — fall through to the SPA.
    return next();
  }
};

module.exports = { socialPreviewMiddleware, prerenderHandler, isSocialCrawler, isCrawler };
