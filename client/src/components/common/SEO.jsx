import { useLayoutEffect } from 'react';
import { Helmet } from 'react-helmet-async';
import { useLocation } from 'react-router-dom';
import { SITE_URL } from '../../config/site';

const SITE_NAME = 'KayTech Hub';
// ?v=2 busts social-network caches of the old share image.
const DEFAULT_IMAGE = `${SITE_URL}/og-image.png?v=2`;
const DEFAULT_IMAGE_ALT = 'KayTech Hub: Learn it. Build it. Earn from it.';

// index.html carries baseline <title>/description/OG tags marked
// data-static-seo for pages that don't render <SEO>. Under React 19,
// react-helmet-async 3 just renders its tags and React hoists them into
// <head>; nothing removes the static copies. That left two <title>s (the
// browser and Google use the FIRST, i.e. the generic one) and duplicate
// descriptions. So while any <SEO> is mounted, the static tags are taken out
// of <head>, and they're restored when the last one unmounts (e.g. navigating
// to a page without <SEO>, so it still has a title).
let mountedCount = 0;
let detachedStaticTags = [];

function useReplaceStaticSeoTags() {
  useLayoutEffect(() => {
    mountedCount += 1;
    if (mountedCount === 1) {
      detachedStaticTags = Array.from(document.head.querySelectorAll('[data-static-seo]'));
      detachedStaticTags.forEach((el) => el.remove());
    }
    return () => {
      mountedCount -= 1;
      if (mountedCount === 0) {
        detachedStaticTags.forEach((el) => document.head.appendChild(el));
        detachedStaticTags = [];
      }
    };
  }, []);
}

// Shared per-page SEO tags (title, meta description, Open Graph) — reuse
// this on every public page instead of hand-rolling <Helmet> per page.
// `image` may be a relative path or an already-absolute URL (e.g. an R2
// cover image); falls back to the site's general branding image.
// `jsonLd` (optional) is one schema.org object or an array of them. It's
// rendered as an inline <script type="application/ld+json"> next to the
// Helmet tags (React 19 doesn't hoist inline scripts; JSON-LD is valid in
// <body>). Crawlers mostly get the server prerender, which carries the
// same data — this keeps the SPA itself consistent.
// `noindex` adds <meta name="robots" content="noindex, follow"> for utility
// pages (e.g. /unsubscribe) that shouldn't appear in search results.
export default function SEO({ title, titleOverride, description, image, type = 'website', jsonLd, noindex = false }) {
  // titleOverride bypasses the "[Page] | KayTech Hub" pattern for the one
  // page (Home) that leads with the site name instead of following it.
  const fullTitle = titleOverride || (title ? `${title} | ${SITE_NAME}` : SITE_NAME);
  // Canonical always points at the primary domain (no query string), so the
  // old vercel.app URL and www.kaytech.lt never compete with kaytech.lt.
  useReplaceStaticSeoTags();
  const { pathname } = useLocation();
  const canonicalUrl = `${SITE_URL}${pathname === '/' ? '/' : pathname.replace(/\/+$/, '')}`;
  const resolvedImage = image
    ? (image.startsWith('http') ? image : `${SITE_URL}${image}`)
    : DEFAULT_IMAGE;

  const jsonLdItems = jsonLd ? (Array.isArray(jsonLd) ? jsonLd : [jsonLd]) : [];

  return (
    <>
    {jsonLdItems.map((data, i) => (
      <script
        key={i}
        type="application/ld+json"
        // Escape "<" so stored content can never close the script tag.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }}
      />
    ))}
    <Helmet>
      <title>{fullTitle}</title>
      {description && <meta name="description" content={description} />}
      {noindex && <meta name="robots" content="noindex, follow" />}
      <link rel="canonical" href={canonicalUrl} />

      <meta property="og:type" content={type} />
      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:title" content={fullTitle} />
      {description && <meta property="og:description" content={description} />}
      <meta property="og:image" content={resolvedImage} />
      {/* Size/alt are only known for the default image, not page covers. */}
      {!image && <meta property="og:image:width" content="1200" />}
      {!image && <meta property="og:image:height" content="630" />}
      {!image && <meta property="og:image:alt" content={DEFAULT_IMAGE_ALT} />}
      <meta property="og:url" content={canonicalUrl} />

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={fullTitle} />
      {description && <meta name="twitter:description" content={description} />}
      <meta name="twitter:image" content={resolvedImage} />
    </Helmet>
    </>
  );
}
