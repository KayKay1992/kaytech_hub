// Public SEO endpoints served from the site root (not under /api):
//   GET /sitemap.xml   — generated from the database (client/vercel.json
//                        proxies https://kaytech.lt/sitemap.xml here)
//   GET /prerender/*   — crawler HTML, see middleware/socialPreview.js
const express = require('express');
const Course = require('../models/Course');
const Service = require('../models/Service');
const BlogPost = require('../models/BlogPost');
const MentorshipProgram = require('../models/MentorshipProgram');
const Event = require('../models/Event');
const JobListing = require('../models/JobListing');
const ScholarshipProgram = require('../models/ScholarshipProgram');
const WorkspacePlan = require('../models/WorkspacePlan');
const { SITE_URL } = require('../config/site');
const { prerenderHandler } = require('../middleware/socialPreview');

const router = express.Router();

// Pages whose content lives in the React code rather than the database.
// Bump this date when you materially edit one of them.
const STATIC_PAGES_UPDATED = '2026-12-11';
const STATIC_PAGES = ['/about', '/kenneth-nwankpa', '/contact', '/corporate-training', '/terms', '/privacy'];
// Bump when the /tech-training-port-harcourt copy changes.
const TECH_TRAINING_UPDATED = '2026-12-07';

const xmlEscape = (value) => String(value)
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&apos;');

const day = (date) => (date ? new Date(date).toISOString().slice(0, 10) : STATIC_PAGES_UPDATED);
const newest = (docs) => docs.reduce((max, d) => (d.updated_at && (!max || d.updated_at > max) ? d.updated_at : max), null);

const SITEMAP_TTL_MS = 10 * 60 * 1000;
let sitemapCache = { xml: null, expires: 0 };

async function buildSitemap() {
  const fields = '_id updated_at';
  const [courses, services, posts, programs, events, jobs, scholarships, plans] = await Promise.all([
    Course.find({ status: 'published' }).select(fields).lean(),
    Service.find({ status: 'active' }).select(fields).lean(),
    BlogPost.find({ status: 'published' }).select(fields).lean(),
    MentorshipProgram.find({ status: 'open' }).select(fields).lean(),
    Event.find().select(fields).lean(),
    JobListing.find({ status: 'open' }).select(fields).lean(),
    ScholarshipProgram.find({ status: 'open' }).select(fields).lean(),
    WorkspacePlan.find({ status: 'active' }).select(fields).lean(),
  ]);

  const everything = [courses, services, posts, programs, events, jobs, scholarships, plans].flat();
  const urls = [
    { path: '/', lastmod: day(newest(everything)) },
    { path: '/courses', lastmod: day(newest(courses)) },
    // Local landing page: copy lives in React, course list comes from the DB.
    { path: '/tech-training-port-harcourt', lastmod: [TECH_TRAINING_UPDATED, day(newest(courses))].sort().pop() },
    { path: '/services', lastmod: day(newest(services)) },
    { path: '/mentorship', lastmod: day(newest(programs)) },
    { path: '/space', lastmod: day(newest(plans)) },
    { path: '/blog', lastmod: day(newest(posts)) },
    // Events have no public detail page — only the list.
    { path: '/events', lastmod: day(newest(events)) },
    { path: '/careers', lastmod: day(newest(jobs)) },
    { path: '/scholarships', lastmod: day(newest(scholarships)) },
    ...STATIC_PAGES.map((path) => ({ path, lastmod: STATIC_PAGES_UPDATED })),
    ...courses.map((d) => ({ path: `/courses/${d._id}`, lastmod: day(d.updated_at) })),
    ...services.map((d) => ({ path: `/services/${d._id}`, lastmod: day(d.updated_at) })),
    ...programs.map((d) => ({ path: `/mentorship/${d._id}`, lastmod: day(d.updated_at) })),
    ...posts.map((d) => ({ path: `/blog/${d._id}`, lastmod: day(d.updated_at) })),
    ...jobs.map((d) => ({ path: `/careers/${d._id}`, lastmod: day(d.updated_at) })),
    ...scholarships.map((d) => ({ path: `/scholarships/${d._id}`, lastmod: day(d.updated_at) })),
  ];

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${xmlEscape(`${SITE_URL}${u.path}`)}</loc><lastmod>${u.lastmod}</lastmod></url>`).join('\n')}
</urlset>
`;
}

router.get('/sitemap.xml', async (req, res) => {
  try {
    if (!sitemapCache.xml || sitemapCache.expires < Date.now()) {
      sitemapCache = { xml: await buildSitemap(), expires: Date.now() + SITEMAP_TTL_MS };
    }
    res.set('Content-Type', 'application/xml; charset=utf-8');
    res.set('Cache-Control', 'public, max-age=600, s-maxage=3600, stale-while-revalidate=86400');
    return res.send(sitemapCache.xml);
  } catch (err) {
    console.error('Sitemap generation failed:', err.message);
    res.set('Retry-After', '120');
    return res.status(503).type('text/plain').send('Sitemap temporarily unavailable');
  }
});

router.get(['/prerender', '/prerender/*'], prerenderHandler);

module.exports = router;
