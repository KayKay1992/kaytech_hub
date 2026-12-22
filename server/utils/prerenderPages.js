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
// og:image/twitter:image only: ?v=2 busts social-network caches of the old
// share image (JSON-LD keeps DEFAULT_IMAGE).
const OG_IMAGE = `${SITE_URL}/og-image.png?v=2`;
const OG_IMAGE_ALT = 'KayTech Hub: Learn it. Build it. Earn from it.';
const LOGO = `${SITE_URL}/brand/kaytech-icon-512.png`;
const HOME_TITLE = 'KayTech Hub | Tech Academy & Innovation Hub — Port Harcourt';
const HOME_DESCRIPTION = 'Practical, job-ready tech courses, business mentorship, and a co-working space in Port Harcourt — with AI skills built into every course.';
const DURATION_ORDER = ['day', 'week', 'month', 'year'];
const DURATION_LABEL = { day: 'Daily', week: 'Weekly', month: 'Monthly', year: 'Yearly' };

// "<Course name> Course in Port Harcourt | KayTech Hub", under 60 chars where
// possible (the brand suffix is dropped first). Mirrors
// client/src/utils/courseSeoTitle.js — keep the two in sync.
const courseSeoTitle = (courseTitle = '') => {
  const name = String(courseTitle).trim();
  const withCourse = /\bcourse$/i.test(name) ? name : `${name} Course`;
  const withCity = /port harcourt/i.test(name) ? withCourse : `${withCourse} in Port Harcourt`;
  const full = `${withCity} | ${SITE_NAME}`;
  return full.length <= 60 ? full : withCity;
};

// /tech-training-port-harcourt copy. Mirrors
// client/src/content/techTrainingPortHarcourt.js — keep the two in sync.
// A client-side `todo` (unconfirmed fact) is never rendered here: crawlers
// only ever get confirmed copy, and todos never go into JSON-LD.
const TECH_TRAINING_PATH = '/tech-training-port-harcourt';
const TECH_TRAINING_TITLE = 'Tech Training in Port Harcourt';
const TECH_TRAINING_DESCRIPTION = 'Practical, in-person tech training in Port Harcourt at KayTech Hub — job-ready courses with AI skills built in, real projects and instructor feedback.';
const TECH_TRAINING_AUDIENCES = [
  ['Students and recent graduates', 'Build practical, portfolio-ready skills alongside (or straight after) your studies.'],
  ['Working professionals', 'Add tech and AI skills you can use in your current role, without starting over.'],
  ['Career changers', 'Start from the level you are at — you tell us your experience when you register.'],
  ['Teams and organisations', 'Need training for a whole team? Request corporate training tailored to your company.'],
];
const TECH_TRAINING_STEPS = [
  ['Classes in Port Harcourt', 'You learn in physical class sessions at KayTech Hub, in a cohort with other students, and attendance is taken every session.'],
  ['Practical projects', 'Coding exercises, assignments and real projects, reviewed and graded by your instructor. No passive video lectures.'],
  ['AI skills in every course', 'Every course bundles AI skills you can use on the job, and students get an AI Tutor in their dashboard for help with concepts.'],
  ['Support after class', 'Lesson notes and resources in your student dashboard, a Student Forum while you learn, and an Alumni Forum once you finish.'],
];
const TECH_TRAINING_FAQS = [
  {
    question: 'Where do the classes take place?',
    answer: 'KayTech Hub is based in Port Harcourt, Rivers State, Nigeria. Message us on WhatsApp or email hello@kaytech.lt for the class location and directions.',
  },
  {
    question: 'Do I need any tech experience before I start?',
    answer: 'Requirements differ by course, and each course page lists its own requirements. When you register, you tell us your experience level (beginner, intermediate or advanced).',
  },
  {
    question: 'How long are the courses, and when do classes hold?',
    answer: 'Each course page shows its duration and any upcoming cohorts with their start dates. Classes run Monday to Saturday between 8am and 6pm. Contact us to confirm the days and times for your cohort.',
  },
  {
    question: 'Will I get a certificate?',
    answer: 'Yes. To earn a certificate, you attend your classes, build a project and defend it. Certificates are issued through your KayTech Hub student dashboard, and certificate holders can join the Alumni Forum and review the course.',
  },
  {
    question: 'How do I pay? Can I pay in installments?',
    answer: 'Yes, paying in installments is available. The course fee is shown on each course page, and payment is offline, by bank transfer or cash. Open scholarship programs are listed on the Scholarships page.',
  },
  {
    question: 'How are AI skills included?',
    answer: 'Every course bundles practical AI skills you can use on the job, and enrolled students also get an AI Tutor in their dashboard for help with course concepts.',
  },
];

// /about (organization) and /kenneth-nwankpa (person). Mirrors
// client/src/content/founder.js and the About page components — keep in
// sync. Founder copy uses ONLY facts already stated on the About page.
// Brand statements (About page + Footer). Mirror of client/src/content/founder.js.
// Vision/Mission speak about Africa and 2035; local SEO pages stay Port Harcourt-focused.
const BRAND_TAGLINE = 'Learn it. Build it. Earn from it.';
const BRAND_PURPOSE = "To unlock Africa's talent: to turn drive into skill, skill into income, and income into the businesses that build the continent.";
const BRAND_VISION = 'By 2035, KayTech Hub will have trained 500,000 Africans, helped 50,000 of them earn from tech skills, and launched 5,000 tech businesses, proving that the next great tech companies are built in Africa, by Africans.';
const BRAND_MISSION = 'We make tech learning practical and accessible: real projects, AI-powered skills, mentorship and a place to build, until every learner can earn from what they know. We start in Port Harcourt, and we will not stop at Port Harcourt.';

const ABOUT_TITLE = 'About KayTech Hub | Tech Academy and Innovation Hub in Port Harcourt';
const ABOUT_DESCRIPTION = 'KayTech Hub is a tech academy and innovation hub in Port Harcourt offering hands-on courses, mentorship, business services and a co-working space.';
const FOUNDER_PATH = '/kenneth-nwankpa';
const FOUNDER_NAME = 'Kenneth Nwankpa';
const FOUNDER_TITLE = 'Kenneth Nwankpa | Founder and CEO of KayTech Hub, Port Harcourt';
const FOUNDER_DESCRIPTION = 'Kenneth Nwankpa is the Founder and CEO of KayTech Hub in Port Harcourt, with a background in industrial automation, full-stack development and AI automation.';
const FOUNDER_PHOTO = '/images/founder-kenneth-nwankpa.jpg';
const FOUNDER_PHOTO_ALT = 'Kenneth Nwankpa, Founder and CEO of KayTech Hub';
const FOUNDER_INTRO = 'Kenneth Nwankpa is the Founder and CEO of KayTech Hub, a tech academy and innovation hub in Port Harcourt.';
const FOUNDER_SECTIONS = [
  ['Engineering background', [
    "Kenneth holds a degree in Chemical and Petrochemical Engineering from Rivers State University. He built his early career as a Process and Field Operator, Field Supervisor, and Panel Operator at Indorama Eleme Fertilizer and Chemical, one of Nigeria's largest petrochemical operations.",
  ]],
  ['Industrial automation and plant operations', [
    'Over the course of his career, he earned certifications in Industrial Automation Engineering (PLC, SCADA, instrumentation and controls), Field Production Operations, and Project Management. He played hands-on roles in the commissioning and turnaround maintenance of multiple industrial plants: high-stakes work where precision, safety, and systems thinking are non-negotiable.',
  ]],
  ['Full-stack web development and AI automation', [
    "Alongside this technical foundation in heavy industry, Kenneth built a second, complementary expertise: full-stack web development and AI automation engineering. That combination, an engineer's discipline for process and precision paired with hands-on software and AI-building skills, is the foundation KayTech Hub is built on.",
  ]],
  ['Why he founded KayTech Hub', [
    'The rigor he learned in the control rooms and process units of heavy industry, applied to software and AI, became the seed of KayTech Hub. What started as one engineer teaching himself to build and automate with code became a bigger question: how many other talented people in Port Harcourt have the same drive, but no accessible, practical way to build real tech skills?',
    'KayTech Hub is the answer: a tech academy and innovation hub combining hands-on courses, business services, mentorship, and a physical space to build in, all under one roof, all with the same principle that shaped his career: master the fundamentals, respect the process, and never stop building.',
  ]],
];
// Kenneth's public profiles (Person.sameAs). Add Facebook, X, etc. here when
// available. Keep in sync with FOUNDER_SAME_AS in client/src/content/founder.js.
const FOUNDER_SAME_AS = [
  'https://www.linkedin.com/in/kenneth-nwankpa-aa5785218',
  'https://www.instagram.com/official_devkay/',
];
const PERSON_ID = `${SITE_URL}${FOUNDER_PATH}#person`;
const ORGANIZATION_ID = `${SITE_URL}/#organization`;

const faqPageLd = (faqs) => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: faqs.map((f) => ({
    '@type': 'Question',
    name: f.question,
    acceptedAnswer: { '@type': 'Answer', text: f.answer },
  })),
});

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

// Blog summary: the admin's excerpt if set, else one generated from the
// Markdown content (the behaviour before excerpts existed).
const blogSummary = (post, max = 160) => (post.excerpt && post.excerpt.trim()) || truncate(post.content, max);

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
  '@id': ORGANIZATION_ID,
  name: SITE_NAME,
  url: `${SITE_URL}/`,
  logo: LOGO,
  image: DEFAULT_IMAGE,
  email: CONTACT_EMAIL,
  description: HOME_DESCRIPTION,
  slogan: BRAND_TAGLINE,
  address: {
    '@type': 'PostalAddress',
    addressLocality: 'Port Harcourt',
    addressRegion: 'Rivers State',
    addressCountry: 'NG',
  },
  founder: { '@type': 'Person', '@id': PERSON_ID, name: FOUNDER_NAME, url: `${SITE_URL}${FOUNDER_PATH}`, sameAs: FOUNDER_SAME_AS },
});

const personLd = () => ({
  '@context': 'https://schema.org',
  '@type': 'Person',
  '@id': PERSON_ID,
  name: FOUNDER_NAME,
  jobTitle: 'Founder and CEO',
  worksFor: { '@type': 'EducationalOrganization', '@id': ORGANIZATION_ID, name: SITE_NAME, url: `${SITE_URL}/` },
  url: `${SITE_URL}${FOUNDER_PATH}`,
  image: `${SITE_URL}${FOUNDER_PHOTO}`,
  alumniOf: { '@type': 'CollegeOrUniversity', name: 'Rivers State University' },
  knowsAbout: ['Web development', 'AI automation', 'Industrial automation', 'Process engineering'],
  sameAs: FOUNDER_SAME_AS,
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
  const ogImage = image ? absUrl(image) : OG_IMAGE;
  // Size/alt are only known for the default image, not page covers.
  const ogImageMeta = image ? '' : `
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta property="og:image:alt" content="${escapeHtml(OG_IMAGE_ALT)}" />`;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(title)}</title>
<meta name="description" content="${escapeHtml(description)}" />
${noindex ? '<meta name="robots" content="noindex" />' : `<link rel="canonical" href="${escapeHtml(url)}" />`}
<link rel="icon" href="/favicon.ico?v=2" sizes="any" />
<meta property="og:type" content="${type}" />
<meta property="og:site_name" content="${SITE_NAME}" />
<meta property="og:title" content="${escapeHtml(title)}" />
<meta property="og:description" content="${escapeHtml(description)}" />
<meta property="og:image" content="${escapeHtml(ogImage)}" />${ogImageMeta}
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
<footer><p>${SITE_NAME} · Port Harcourt, Rivers State, Nigeria · <a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a> · <a href="/tech-training-port-harcourt">Tech Training in Port Harcourt</a></p></footer>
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
<p><a href="/courses">View all courses</a> · <a href="/tech-training-port-harcourt">Tech training in Port Harcourt</a></p>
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
<p>Practical, job-ready tech courses — every course bundles real AI skills you can use on the job. Classes hold in person in Port Harcourt — <a href="/tech-training-port-harcourt">how our tech training works</a>.</p>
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
    title: courseSeoTitle(course.title),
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

async function techTrainingPortHarcourtPage() {
  const courses = await Course.find({ status: 'published' }).sort({ created_at: -1 });
  const crumbs = [{ name: 'Home', path: '/' }, { name: TECH_TRAINING_TITLE, path: TECH_TRAINING_PATH }];
  return ok(renderDocument({
    title: `${TECH_TRAINING_TITLE} | ${SITE_NAME}`,
    description: TECH_TRAINING_DESCRIPTION,
    path: TECH_TRAINING_PATH,
    jsonLd: [faqPageLd(TECH_TRAINING_FAQS), breadcrumbLd(crumbs)],
    body: `${breadcrumbHtml(crumbs)}
<h1>${escapeHtml(TECH_TRAINING_TITLE)}</h1>
<p>Practical, job-ready tech courses taught in person in Port Harcourt — with AI skills built into every course.</p>
<h2>Who our training is for</h2>
<ul>${TECH_TRAINING_AUDIENCES.map(([t, d]) => `<li><strong>${escapeHtml(t)}</strong> — ${escapeHtml(d)}</li>`).join('')}</ul>
<p><a href="/corporate-training">Corporate training for teams</a></p>
<h2>Courses available in Port Harcourt</h2>
${cardList(courses.map((c) => ({ title: c.title, href: `/courses/${c._id}`, image: c.image_url, meta: [c.category, c.duration, naira(c.price)].filter(Boolean).join(' · '), text: truncate(c.description, 220) })))}
<p><a href="/courses">All courses</a></p>
<h2>How learning works</h2>
<ul>${TECH_TRAINING_STEPS.map(([t, d]) => `<li><strong>${escapeHtml(t)}</strong> — ${escapeHtml(d)}</li>`).join('')}</ul>
<h2>Frequently asked questions</h2>
${TECH_TRAINING_FAQS.map((f) => `<h3>${escapeHtml(f.question)}</h3>
<p>${escapeHtml(f.answer)}</p>`).join('\n')}
<h2>Ready to start learning in Port Harcourt?</h2>
<p>Choose a course above and register your interest — we'll be in touch to confirm your spot. Questions? <a href="/contact">Contact us</a>.</p>`,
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
${cardList(posts.map((p) => ({ title: p.title, href: `/blog/${p._id}`, image: p.image_url, meta: fmtDate(p.published_at), text: blogSummary(p, 200) })))}`,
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
    description: blogSummary(post),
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
    description: blogSummary(post),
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

async function aboutPage() {
  const crumbs = [{ name: 'Home', path: '/' }, { name: 'About', path: '/about' }];
  return ok(renderDocument({
    title: ABOUT_TITLE,
    description: ABOUT_DESCRIPTION,
    path: '/about',
    jsonLd: [organizationLd(), breadcrumbLd(crumbs)],
    body: `${breadcrumbHtml(crumbs)}
<h1>About Us</h1>
<h2>Our Story</h2>
<p>${escapeHtml(BRAND_TAGLINE)}</p>
<p>KayTech Hub was born from an unlikely place: the control rooms and process units of one of Nigeria's largest fertilizer and petrochemical plants. Our founder, <a href="${FOUNDER_PATH}">${FOUNDER_NAME}</a>, spent years as a Process and Field Operator in heavy industry — monitoring critical systems, running PLCs and SCADA platforms, commissioning multi-million-dollar plants, and living by one unshakeable rule: precision and discipline aren't optional, they're survival.</p>
<p>That same rigor, applied to software and AI, became the seed of KayTech Hub. What started as one engineer teaching himself to build and automate with code became a bigger question: how many other talented people in Port Harcourt have the same drive, but no accessible, practical way to build real tech skills? Not another theory-heavy course. Not a program built for Lagos or San Francisco. Something built here, for the way Port Harcourt actually works.</p>
<p>KayTech Hub is our answer — a tech academy and innovation hub combining hands-on courses, business services, mentorship, and a physical space to build in, all under one roof, all with the same principle that shaped our founder's career: master the fundamentals, respect the process, and never stop building.</p>
<h2>Our Purpose</h2>
<p>${escapeHtml(BRAND_PURPOSE)}</p>
<h2>Our Vision</h2>
<p>${escapeHtml(BRAND_VISION)}</p>
<h2>Our Mission</h2>
<p>${escapeHtml(BRAND_MISSION)}</p>
<h2><a href="${FOUNDER_PATH}">${FOUNDER_NAME}</a>, Founder &amp; CEO</h2>
<img src="${FOUNDER_PHOTO}" alt="${escapeHtml(FOUNDER_PHOTO_ALT)}" width="640" height="962" loading="lazy" />
<p>${escapeHtml(FOUNDER_SECTIONS[0][1][0])}</p>
<p><a href="${FOUNDER_PATH}">Read more about Kenneth</a> · <a href="/courses">Explore our courses</a></p>`,
  }));
}

async function founderPage() {
  const crumbs = [{ name: 'Home', path: '/' }, { name: 'About', path: '/about' }, { name: FOUNDER_NAME, path: FOUNDER_PATH }];
  return ok(renderDocument({
    title: FOUNDER_TITLE,
    description: FOUNDER_DESCRIPTION,
    path: FOUNDER_PATH,
    image: FOUNDER_PHOTO,
    type: 'profile',
    jsonLd: [personLd(), breadcrumbLd(crumbs)],
    body: `${breadcrumbHtml(crumbs)}
<h1>${FOUNDER_NAME}</h1>
<img src="${FOUNDER_PHOTO}" alt="${escapeHtml(FOUNDER_PHOTO_ALT)}" width="640" height="962" />
<p>${escapeHtml(FOUNDER_INTRO)}</p>
${FOUNDER_SECTIONS.map(([heading, paras]) => `<h2>${escapeHtml(heading)}</h2>
${paras.map((t) => `<p>${escapeHtml(t)}</p>`).join('\n')}`).join('\n')}
<p><a href="/courses">Explore our courses</a> · <a href="/about">About KayTech Hub</a></p>`,
  }));
}

// ── Router ──────────────────────────────────────────────────────────────────
const LIST_PAGES = {
  '/': homePage,
  '/courses': coursesPage,
  [TECH_TRAINING_PATH]: techTrainingPortHarcourtPage,
  '/services': servicesPage,
  '/mentorship': mentorshipPage,
  '/blog': blogPage,
  '/events': eventsPage,
  '/space': spacePage,
  '/careers': careersPage,
  '/scholarships': scholarshipsPage,
  '/about': aboutPage,
  [FOUNDER_PATH]: founderPage,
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

module.exports = { renderPage, isPrerenderablePath, stripMarkdown, truncate, courseSeoTitle, SITE_NAME };
