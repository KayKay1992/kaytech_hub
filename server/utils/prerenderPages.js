// Server-rendered HTML for public pages, served ONLY to crawlers (search
// engines + social link previews) via middleware/socialPreview.js. Regular
// visitors always get the React SPA. Content mirrors what the SPA shows
// (same filters as the public API controllers), so this is dynamic
// rendering, not cloaking. No client JS is included on purpose: the page
// must be complete without any browser API call.
const mongoose = require('mongoose');
const Course = require('../models/Course');
const Cohort = require('../models/Cohort');
const Service = require('../models/Service');
const BlogPost = require('../models/BlogPost');
require('../models/User'); // registers the model for BlogPost.populate('author_id')
const MentorshipProgram = require('../models/MentorshipProgram');
const Event = require('../models/Event');
const JobListing = require('../models/JobListing');
const ScholarshipProgram = require('../models/ScholarshipProgram');
const WorkspacePlan = require('../models/WorkspacePlan');
const { SITE_URL } = require('../config/site');
const { markdownToHtml, escapeHtml } = require('./markdownToHtml');

const SITE_NAME = 'KayTech Hub';
const CONTACT_EMAIL = 'hello@kaytech.lt';
const DEFAULT_IMAGE = `${SITE_URL}/og-image.png`;
const LOGO = `${SITE_URL}/pwa-512x512.png`;
const HOME_TITLE = 'KayTech Hub | Tech Academy & Innovation Hub — Port Harcourt';
const HOME_DESCRIPTION = 'Practical, job-ready tech courses, business mentorship, and a co-working space in Port Harcourt — with AI skills built into every course.';
const DURATION_ORDER = ['day', 'week', 'month', 'year'];
const DURATION_LABEL = { day: 'Daily', week: 'Weekly', month: 'Monthly', year: 'Yearly' };

// ── Small helpers ───────────────────────────────────────────────────────────
const stripMarkdown = (value = '') => String(value)
  .replace(/```[\s\S]*?```/g, ' ')
  .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
  .replace(/^\s{0,3}#{1,6}\s+/gm, '')
  .replace(/^\s*>\s?/gm, '')
  .replace(/^\s*([-*+]|\d+[.)])\s+/gm, '')
  .replace(/(\*\*|__|~~|`)/g, '')
  .replace(/\s+/g, ' ')
  .trim();

const truncate = (value = '', max = 160) => {
  const text = stripMarkdown(value);
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
};

const naira = (amount) => (amount || amount === 0 ? `₦${Number(amount).toLocaleString('en-NG')}` : '');
const fmtDate = (date) => (date ? new Date(date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : '');
const isoDate = (date) => (date ? new Date(date).toISOString() : undefined);
const absUrl = (pathOrUrl) => (/^https?:\/\//.test(pathOrUrl || '') ? pathOrUrl : `${SITE_URL}${pathOrUrl}`);
const isObjectId = (id) => mongoose.Types.ObjectId.isValid(id) && String(new mongoose.Types.ObjectId(id)) === id.toLowerCase();

// Plain multi-line text (descriptions, requirements) → escaped paragraphs.
const paragraphs = (text = '') => String(text)
  .split(/\n+/)
  .map((line) => line.trim())
  .filter(Boolean)
  .map((line) => `<p>${escapeHtml(line)}</p>`)
  .join('\n');

// JSON-LD must never let a "</script>" in stored content close the tag.
const jsonLdTag = (data) => `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;

const organizationLd = () => ({
  '@context': 'https://schema.org',
  '@type': 'EducationalOrganization',
  name: SITE_NAME,
  url: `${SITE_URL}/`,
  logo: LOGO,
  image: DEFAULT_IMAGE,
  email: CONTACT_EMAIL,
  description: HOME_DESCRIPTION,
  address: {
    '@type': 'PostalAddress',
    addressLocality: 'Port Harcourt',
    addressRegion: 'Rivers State',
    addressCountry: 'NG',
  },
});

const breadcrumbLd = (items) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map((item, i) => ({
    '@type': 'ListItem',
    position: i + 1,
    name: item.name,
    item: absUrl(item.path),
  })),
});

const breadcrumbHtml = (items) => `<nav class="crumbs" aria-label="Breadcrumb">${items
  .map((item, i) => (i === items.length - 1
    ? `<span>${escapeHtml(item.name)}</span>`
    : `<a href="${escapeHtml(item.path)}">${escapeHtml(item.name)}</a>`))
  .join(' / ')}</nav>`;

const cardList = (items) => (items.length
  ? `<ul class="cards">${items.map((item) => `<li>
  ${item.image ? `<img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.title)}" loading="lazy" />` : ''}
  <h3>${item.href ? `<a href="${escapeHtml(item.href)}">${escapeHtml(item.title)}</a>` : escapeHtml(item.title)}</h3>
  ${item.meta ? `<p class="meta">${escapeHtml(item.meta)}</p>` : ''}
  ${item.text ? `<p>${escapeHtml(item.text)}</p>` : ''}
</li>`).join('\n')}</ul>`
  : '<p>Nothing listed right now — check back soon.</p>');

// ── Document shell ──────────────────────────────────────────────────────────
const NAV = [
  ['/', 'Home'], ['/courses', 'Courses'], ['/services', 'Services'], ['/mentorship', 'Mentorship'],
  ['/space', 'Space'], ['/events', 'Events'], ['/blog', 'Blog'], ['/scholarships', 'Scholarships'],
  ['/careers', 'Careers'], ['/about', 'About'], ['/contact', 'Contact'],
];

function renderDocument({ title, description, path, image, type = 'website', jsonLd = [], body, noindex = false }) {
  const url = absUrl(path === '/' ? '/' : path.replace(/\/+$/, ''));
  const ogImage = image ? absUrl(image) : DEFAULT_IMAGE;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(title)}</title>
<meta name="description" content="${escapeHtml(description)}" />
${noindex ? '<meta name="robots" content="noindex" />' : `<link rel="canonical" href="${escapeHtml(url)}" />`}
<link rel="icon" href="/favicon.ico" />
<meta property="og:type" content="${type}" />
<meta property="og:site_name" content="${SITE_NAME}" />
<meta property="og:title" content="${escapeHtml(title)}" />
<meta property="og:description" content="${escapeHtml(description)}" />
<meta property="og:image" content="${escapeHtml(ogImage)}" />
<meta property="og:url" content="${escapeHtml(url)}" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="${escapeHtml(title)}" />
<meta name="twitter:description" content="${escapeHtml(description)}" />
<meta name="twitter:image" content="${escapeHtml(ogImage)}" />
${jsonLd.map(jsonLdTag).join('\n')}
<style>
body{margin:0;font:17px/1.7 Inter,system-ui,sans-serif;color:#5B6072;background:#F5F6FA}
header,footer{background:#10142B;color:#F5F6FA;padding:16px 24px}
header a,footer a{color:#F5F6FA;margin-right:14px;text-decoration:none}
main{max-width:860px;margin:0 auto;padding:32px 20px}
h1,h2,h3{font-family:'Clash Display',system-ui,sans-serif;color:#10142B;line-height:1.2}
a{color:#9a5b00}.crumbs{font-size:.9rem;margin-bottom:12px}.meta{font-size:.9rem}
img{max-width:100%;height:auto;border-radius:12px}
.cards{list-style:none;padding:0;display:grid;gap:20px}.cards li{background:#fff;border-radius:16px;padding:18px}
</style>
</head>
<body>
<header><strong>${SITE_NAME}</strong><nav>${NAV.map(([href, label]) => `<a href="${href}">${label}</a>`).join('')}</nav></header>
<main>
${body}
</main>
<footer><p>${SITE_NAME} · Port Harcourt, Rivers State, Nigeria · <a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a></p></footer>
</body>
</html>`;
}

const notFound = (path) => ({
  status: 404,
  html: renderDocument({
    title: `Page not found | ${SITE_NAME}`,
    description: "We couldn't find that page.",
    path,
    noindex: true,
    body: '<h1>Page not found</h1><p>This page doesn\'t exist or is no longer available. <a href="/">Go to the home page</a>.</p>',
  }),
});

const ok = (html) => ({ status: 200, html });

// ── Page builders ───────────────────────────────────────────────────────────
async function homePage() {
  const [courses, programs, services, plans] = await Promise.all([
    Course.find({ status: 'published', featured: true }).sort({ created_at: -1 }).limit(4),
    MentorshipProgram.find({ status: 'open' }).sort({ created_at: -1 }).limit(4),
    Service.find({ status: 'active' }).sort({ created_at: -1 }).limit(4),
    WorkspacePlan.find({ status: 'active' }),
  ]);
  const sortedPlans = plans
    .sort((a, b) => DURATION_ORDER.indexOf(a.duration) - DURATION_ORDER.indexOf(b.duration) || a.price - b.price)
    .slice(0, 4);

  return ok(renderDocument({
    title: HOME_TITLE,
    description: HOME_DESCRIPTION,
    path: '/',
    jsonLd: [organizationLd()],
    body: `<h1>Tech Academy &amp; Innovation Hub in Port Harcourt</h1>
<p>${escapeHtml(HOME_DESCRIPTION)}</p>
<h2>Featured courses</h2>
${cardList(courses.map((c) => ({ title: c.title, href: `/courses/${c._id}`, image: c.image_url, meta: [c.duration, naira(c.price)].filter(Boolean).join(' · '), text: truncate(c.description, 200) })))}
<p><a href="/courses">View all courses</a></p>
<h2>Mentorship programs</h2>
${cardList(programs.map((p) => ({ title: p.title, href: `/mentorship/${p._id}`, image: p.image_url, meta: [p.duration, naira(p.price)].filter(Boolean).join(' · '), text: truncate(p.description, 200) })))}
<p><a href="/mentorship">View all mentorship programs</a></p>
<h2>Services</h2>
${cardList(services.map((s) => ({ title: s.title, href: `/services/${s._id}`, image: s.image_url, text: truncate(s.description, 200) })))}
<p><a href="/services">View all services</a></p>
<h2>Co-working space</h2>
${cardList(sortedPlans.map((p) => ({ title: p.name, image: p.image_url, meta: `${DURATION_LABEL[p.duration] || p.duration} · ${naira(p.price)}` })))}
<p><a href="/space">View all space plans</a></p>`,
  }));
}

async function coursesPage() {
  const courses = await Course.find({ status: 'published' }).sort({ created_at: -1 });
  return ok(renderDocument({
    title: `Courses | ${SITE_NAME}`,
    description: 'Explore practical, job-ready tech courses at KayTech Academy — every course bundles real AI skills you can use on the job.',
    path: '/courses',
    jsonLd: [breadcrumbLd([{ name: 'Home', path: '/' }, { name: 'Courses', path: '/courses' }])],
    body: `<h1>Courses</h1>
<p>Practical, job-ready tech courses — every course bundles real AI skills you can use on the job.</p>
${cardList(courses.map((c) => ({ title: c.title, href: `/courses/${c._id}`, image: c.image_url, meta: [c.category, c.duration, naira(c.price)].filter(Boolean).join(' · '), text: truncate(c.description, 220) })))}`,
  }));
}

async function courseDetailPage(id) {
  const course = await Course.findOne({ _id: id, status: 'published' });
  if (!course) return null;
  const cohorts = await Cohort.find({ course_id: course._id, status: { $in: ['upcoming', 'active'] } }).sort({ start_date: 1 });
  const path = `/courses/${course._id}`;
  const crumbs = [{ name: 'Home', path: '/' }, { name: 'Courses', path: '/courses' }, { name: course.title, path }];

  const courseLd = {
    '@context': 'https://schema.org',
    '@type': 'Course',
    name: course.title,
    description: truncate(course.description, 300),
    url: absUrl(path),
    image: course.image_url || DEFAULT_IMAGE,
    provider: { '@type': 'EducationalOrganization', name: SITE_NAME, sameAs: `${SITE_URL}/` },
    inLanguage: 'en',
  };
  if (course.price || course.price === 0) {
    courseLd.offers = [{ '@type': 'Offer', category: course.price ? 'Paid' : 'Free', price: course.price, priceCurrency: 'NGN' }];
  }
  if (cohorts.length) {
    courseLd.hasCourseInstance = cohorts.map((c) => ({
      '@type': 'CourseInstance',
      name: c.name,
      courseMode: 'Onsite',
      location: { '@type': 'Place', name: SITE_NAME, address: { '@type': 'PostalAddress', addressLocality: 'Port Harcourt', addressCountry: 'NG' } },
      ...(c.start_date ? { startDate: isoDate(c.start_date) } : {}),
      ...(c.end_date ? { endDate: isoDate(c.end_date) } : {}),
    }));
  }
  if (course.review_count > 0) {
    courseLd.aggregateRating = { '@type': 'AggregateRating', ratingValue: course.average_rating, reviewCount: course.review_count, bestRating: 5 };
  }

  return ok(renderDocument({
    title: `${course.title} | ${SITE_NAME}`,
    description: truncate(course.description),
    path,
    image: course.image_url,
    jsonLd: [courseLd, breadcrumbLd(crumbs)],
    body: `${breadcrumbHtml(crumbs)}
<h1>${escapeHtml(course.title)}</h1>
${course.image_url ? `<img src="${escapeHtml(course.image_url)}" alt="${escapeHtml(course.title)}" />` : ''}
<p class="meta">${escapeHtml([course.category, course.duration, naira(course.price)].filter(Boolean).join(' · '))}</p>
${paragraphs(course.description)}
${course.curriculum ? `<h2>Curriculum</h2>${paragraphs(course.curriculum)}` : ''}
${course.requirements ? `<h2>Requirements</h2>${paragraphs(course.requirements)}` : ''}
${cohorts.length ? `<h2>Upcoming cohorts</h2><ul>${cohorts.map((c) => `<li>${escapeHtml(c.name)}${c.start_date ? ` — starts ${escapeHtml(fmtDate(c.start_date))}` : ''}</li>`).join('')}</ul>` : ''}
<p><a href="${path}/register">Register your interest</a></p>`,
  }));
}

async function servicesPage() {
  const services = await Service.find({ status: 'active' }).sort({ created_at: -1 });
  return ok(renderDocument({
    title: `Services | ${SITE_NAME}`,
    description: 'Practical, no-fluff business consulting from KayTech Hub — web development, branding, marketing, and AI integration for founders and teams.',
    path: '/services',
    jsonLd: [breadcrumbLd([{ name: 'Home', path: '/' }, { name: 'Services', path: '/services' }])],
    body: `<h1>Services</h1>
<p>Web development, branding, marketing, consultation and AI integration for founders and teams.</p>
${cardList(services.map((s) => ({ title: s.title, href: `/services/${s._id}`, image: s.image_url, meta: s.starting_price ? `From ${naira(s.starting_price)}` : '', text: truncate(s.description, 220) })))}
<p><a href="/corporate-training">Corporate training for teams</a></p>`,
  }));
}

async function serviceDetailPage(id) {
  const service = await Service.findById(id);
  if (!service) return null;
  const path = `/services/${service._id}`;
  const crumbs = [{ name: 'Home', path: '/' }, { name: 'Services', path: '/services' }, { name: service.title, path }];
  return ok(renderDocument({
    title: `${service.title} | ${SITE_NAME}`,
    description: truncate(service.description),
    path,
    image: service.image_url,
    jsonLd: [breadcrumbLd(crumbs)],
    body: `${breadcrumbHtml(crumbs)}
<h1>${escapeHtml(service.title)}</h1>
${service.image_url ? `<img src="${escapeHtml(service.image_url)}" alt="${escapeHtml(service.title)}" />` : ''}
${service.starting_price ? `<p class="meta">From ${escapeHtml(naira(service.starting_price))}</p>` : ''}
${paragraphs(service.detailed_description || service.description)}
${service.features?.length ? `<h2>What's included</h2><ul>${service.features.map((f) => `<li>${escapeHtml(f)}</li>`).join('')}</ul>` : ''}
${service.process_steps?.length ? `<h2>How it works</h2><ol>${service.process_steps.map((s) => `<li><strong>${escapeHtml(s.title)}</strong>${s.description ? ` — ${escapeHtml(s.description)}` : ''}</li>`).join('')}</ol>` : ''}
${(service.gallery_images || []).map((src) => `<img src="${escapeHtml(src)}" alt="${escapeHtml(service.title)}" loading="lazy" />`).join('\n')}
<p><a href="${path}/request">Request this service</a></p>`,
  }));
}

async function mentorshipPage() {
  const programs = await MentorshipProgram.find({ status: 'open' }).sort({ created_at: -1 });
  return ok(renderDocument({
    title: `Mentorship Programs | ${SITE_NAME}`,
    description: "Join a paid mentorship program at KayTech Hub and get paired with people who've done the work, not just talked about it.",
    path: '/mentorship',
    jsonLd: [breadcrumbLd([{ name: 'Home', path: '/' }, { name: 'Mentorship', path: '/mentorship' }])],
    body: `<h1>Mentorship Programs</h1>
${cardList(programs.map((p) => ({ title: p.title, href: `/mentorship/${p._id}`, image: p.image_url, meta: [p.duration, naira(p.price)].filter(Boolean).join(' · '), text: truncate(p.description, 220) })))}`,
  }));
}

async function mentorshipDetailPage(id) {
  const program = await MentorshipProgram.findById(id);
  if (!program) return null;
  const path = `/mentorship/${program._id}`;
  const crumbs = [{ name: 'Home', path: '/' }, { name: 'Mentorship', path: '/mentorship' }, { name: program.title, path }];
  return ok(renderDocument({
    title: `${program.title} | ${SITE_NAME}`,
    description: truncate(program.description),
    path,
    image: program.image_url,
    jsonLd: [breadcrumbLd(crumbs)],
    body: `${breadcrumbHtml(crumbs)}
<h1>${escapeHtml(program.title)}</h1>
${program.image_url ? `<img src="${escapeHtml(program.image_url)}" alt="${escapeHtml(program.title)}" />` : ''}
<p class="meta">${escapeHtml([program.duration, naira(program.price), program.status === 'closed' ? 'Registration closed' : ''].filter(Boolean).join(' · '))}</p>
${paragraphs(program.description)}
${program.schedule_info ? `<h2>Schedule</h2>${paragraphs(program.schedule_info)}` : ''}`,
  }));
}

async function blogPage() {
  const posts = await BlogPost.find({ status: 'published' }).sort({ published_at: -1 });
  return ok(renderDocument({
    title: `Blog | ${SITE_NAME}`,
    description: 'Articles, updates, and insights from the KayTech Hub team on tech, careers, and building in Port Harcourt.',
    path: '/blog',
    jsonLd: [breadcrumbLd([{ name: 'Home', path: '/' }, { name: 'Blog', path: '/blog' }])],
    body: `<h1>Blog</h1>
${cardList(posts.map((p) => ({ title: p.title, href: `/blog/${p._id}`, image: p.image_url, meta: fmtDate(p.published_at), text: truncate(p.content, 200) })))}`,
  }));
}

async function blogDetailPage(id) {
  const post = await BlogPost.findOne({ _id: id, status: 'published' }).populate('author_id', 'name');
  if (!post) return null;
  const path = `/blog/${post._id}`;
  const crumbs = [{ name: 'Home', path: '/' }, { name: 'Blog', path: '/blog' }, { name: post.title, path }];
  const authorName = post.author_id?.name || SITE_NAME;
  const postingLd = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title.slice(0, 110),
    description: truncate(post.content),
    image: [post.image_url || DEFAULT_IMAGE],
    datePublished: isoDate(post.published_at || post.created_at),
    dateModified: isoDate(post.updated_at || post.published_at),
    author: post.author_id?.name
      ? { '@type': 'Person', name: authorName }
      : { '@type': 'Organization', name: SITE_NAME, url: `${SITE_URL}/` },
    publisher: { '@type': 'Organization', name: SITE_NAME, logo: { '@type': 'ImageObject', url: LOGO } },
    mainEntityOfPage: { '@type': 'WebPage', '@id': absUrl(path) },
  };
  return ok(renderDocument({
    title: `${post.title} | ${SITE_NAME}`,
    description: truncate(post.content),
    path,
    image: post.image_url,
    type: 'article',
    jsonLd: [postingLd, breadcrumbLd(crumbs)],
    body: `${breadcrumbHtml(crumbs)}
<article>
<h1>${escapeHtml(post.title)}</h1>
<p class="meta">${escapeHtml(authorName)} · <time datetime="${isoDate(post.published_at) || ''}">${escapeHtml(fmtDate(post.published_at))}</time></p>
${post.image_url ? `<img src="${escapeHtml(post.image_url)}" alt="${escapeHtml(post.title)}" />` : ''}
${markdownToHtml(post.content)}
</article>`,
  }));
}

async function eventsPage() {
  const events = await Event.find().sort({ date: 1 });
  const now = Date.now();
  return ok(renderDocument({
    title: `Events | ${SITE_NAME}`,
    description: "Workshops, meetups, hackathons, and info sessions happening at KayTech Hub — see what's coming up and register.",
    path: '/events',
    jsonLd: [breadcrumbLd([{ name: 'Home', path: '/' }, { name: 'Events', path: '/events' }])],
    body: `<h1>Events</h1>
${cardList(events.map((e) => ({
    title: e.title,
    image: e.image_url,
    href: new Date(e.date).getTime() >= now ? `/events/${e._id}/register` : null,
    meta: [fmtDate(e.date), e.location, e.is_paid ? naira(e.price) : 'Free', new Date(e.date).getTime() < now ? 'Ended' : ''].filter(Boolean).join(' · '),
    text: truncate(e.description, 220),
  })))}`,
  }));
}

async function spacePage() {
  const plans = (await WorkspacePlan.find({ status: 'active' }))
    .sort((a, b) => DURATION_ORDER.indexOf(a.duration) - DURATION_ORDER.indexOf(b.duration) || a.price - b.price);
  return ok(renderDocument({
    title: `Co-working Space | ${SITE_NAME}`,
    description: 'Reserve a reliable co-working and research space at KayTech Hub — free power, free data, and a quiet place to get work done.',
    path: '/space',
    jsonLd: [breadcrumbLd([{ name: 'Home', path: '/' }, { name: 'Space', path: '/space' }])],
    body: `<h1>Co-working Space</h1>
<p>A reliable co-working and research space in Port Harcourt — free power, free data, and a quiet place to get work done.</p>
${cardList(plans.map((p) => ({ title: p.name, image: p.image_url, href: `/space/${p._id}/reserve`, meta: `${DURATION_LABEL[p.duration] || p.duration} · ${naira(p.price)}`, text: Array.isArray(p.perks) ? p.perks.join(' · ') : (p.perks || '') })))}`,
  }));
}

async function careersPage() {
  const jobs = await JobListing.find({ status: 'open' }).sort({ posted_at: -1 });
  return ok(renderDocument({
    title: `Careers | ${SITE_NAME}`,
    description: 'Open roles at KayTech Hub across teaching, operations, and building the Hub itself — join our team in Port Harcourt.',
    path: '/careers',
    jsonLd: [breadcrumbLd([{ name: 'Home', path: '/' }, { name: 'Careers', path: '/careers' }])],
    body: `<h1>Careers</h1>
${cardList(jobs.map((j) => ({ title: j.title, href: `/careers/${j._id}`, meta: [j.type, j.location].filter(Boolean).join(' · '), text: truncate(j.description, 220) })))}`,
  }));
}

async function jobDetailPage(id) {
  const job = await JobListing.findById(id);
  if (!job) return null;
  const path = `/careers/${job._id}`;
  const crumbs = [{ name: 'Home', path: '/' }, { name: 'Careers', path: '/careers' }, { name: job.title, path }];
  return ok(renderDocument({
    title: `${job.title} | ${SITE_NAME}`,
    description: truncate(job.description),
    path,
    jsonLd: [breadcrumbLd(crumbs)],
    body: `${breadcrumbHtml(crumbs)}
<h1>${escapeHtml(job.title)}</h1>
<p class="meta">${escapeHtml([job.type, job.location, job.status === 'closed' ? 'Closed' : ''].filter(Boolean).join(' · '))}</p>
${paragraphs(job.description)}
${job.requirements ? `<h2>Requirements</h2>${paragraphs(Array.isArray(job.requirements) ? job.requirements.join('\n') : job.requirements)}` : ''}`,
  }));
}

async function scholarshipsPage() {
  const programs = await ScholarshipProgram.find({ status: 'open' }).sort({ created_at: -1 });
  return ok(renderDocument({
    title: `Scholarships | ${SITE_NAME}`,
    description: 'Open scholarship programs at KayTech Academy — apply for support towards a practical tech course in Port Harcourt.',
    path: '/scholarships',
    jsonLd: [breadcrumbLd([{ name: 'Home', path: '/' }, { name: 'Scholarships', path: '/scholarships' }])],
    body: `<h1>Scholarships</h1>
${cardList(programs.map((p) => ({ title: p.title, href: `/scholarships/${p._id}`, image: p.image_url, text: truncate(p.description, 220) })))}`,
  }));
}

async function scholarshipDetailPage(id) {
  const program = await ScholarshipProgram.findById(id).populate('course_id', 'title');
  if (!program) return null;
  const path = `/scholarships/${program._id}`;
  const crumbs = [{ name: 'Home', path: '/' }, { name: 'Scholarships', path: '/scholarships' }, { name: program.title, path }];
  return ok(renderDocument({
    title: `${program.title} | ${SITE_NAME}`,
    description: truncate(program.description),
    path,
    image: program.image_url,
    jsonLd: [breadcrumbLd(crumbs)],
    body: `${breadcrumbHtml(crumbs)}
<h1>${escapeHtml(program.title)}</h1>
${program.image_url ? `<img src="${escapeHtml(program.image_url)}" alt="${escapeHtml(program.title)}" />` : ''}
<p class="meta">${escapeHtml(program.applies_to_all_courses ? 'Applies to all courses' : (program.course_id?.title ? `For ${program.course_id.title}` : ''))}</p>
${paragraphs(program.description)}
${program.requirements ? `<h2>Requirements</h2>${paragraphs(program.requirements)}` : ''}`,
  }));
}

// ── Router ──────────────────────────────────────────────────────────────────
const LIST_PAGES = {
  '/': homePage,
  '/courses': coursesPage,
  '/services': servicesPage,
  '/mentorship': mentorshipPage,
  '/blog': blogPage,
  '/events': eventsPage,
  '/space': spacePage,
  '/careers': careersPage,
  '/scholarships': scholarshipsPage,
};

const DETAIL_PAGES = {
  courses: courseDetailPage,
  services: serviceDetailPage,
  mentorship: mentorshipDetailPage,
  blog: blogDetailPage,
  careers: jobDetailPage,
  scholarships: scholarshipDetailPage,
};

// Paths this module can render. Anything else returns null so callers can
// fall through to the normal SPA.
const isPrerenderablePath = (pathname) => {
  const clean = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');
  if (LIST_PAGES[clean]) return true;
  const match = clean.match(/^\/([a-z]+)\/([^/]+)$/);
  return Boolean(match && DETAIL_PAGES[match[1]]);
};

// Returns { status, html } for a prerenderable path, or null otherwise.
async function renderPage(pathname) {
  const clean = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');
  if (LIST_PAGES[clean]) return LIST_PAGES[clean]();

  const match = clean.match(/^\/([a-z]+)\/([^/]+)$/);
  if (!match || !DETAIL_PAGES[match[1]]) return null;
  if (!isObjectId(match[2])) return notFound(clean);
  return (await DETAIL_PAGES[match[1]](match[2])) || notFound(clean);
}

module.exports = { renderPage, isPrerenderablePath, stripMarkdown, truncate, SITE_NAME };
