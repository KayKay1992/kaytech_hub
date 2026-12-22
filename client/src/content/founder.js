// Founder page (/kenneth-nwankpa) copy + structured data, and the shared
// Organization/Person JSON-LD used on /about.
//
// RULE: only facts already stated on the About page (AcademyStory +
// FounderProfile). No invented achievements, dates, awards or quotes.
//
// Mirrored in server/utils/prerenderPages.js (FOUNDER_*) for the crawler
// prerender — keep the two in sync when editing.
import { SITE_URL } from '../config/site';

export const FOUNDER_PATH = '/kenneth-nwankpa';
export const FOUNDER_NAME = 'Kenneth Nwankpa';
export const FOUNDER_TITLE = 'Kenneth Nwankpa | Founder and CEO of KayTech Hub, Port Harcourt';
export const FOUNDER_DESCRIPTION = 'Kenneth Nwankpa is the Founder and CEO of KayTech Hub in Port Harcourt, with a background in industrial automation, full-stack development and AI automation.';
export const FOUNDER_PHOTO = '/images/founder-kenneth-nwankpa.jpg';
export const FOUNDER_PHOTO_ALT = 'Kenneth Nwankpa, Founder and CEO of KayTech Hub';

// Brand statements (About page + Footer). Mirrored in server/utils/prerenderPages.js.
// Vision/Mission speak about Africa and 2035; local SEO pages stay Port Harcourt-focused.
export const BRAND_TAGLINE = 'Learn it. Build it. Earn from it.';
export const BRAND_PURPOSE = "To unlock Africa's talent: to turn drive into skill, skill into income, and income into the businesses that build the continent.";
export const BRAND_VISION = 'By 2035, KayTech Hub will have trained 500,000 Africans, helped 50,000 of them earn from tech skills, and launched 5,000 tech businesses, proving that the next great tech companies are built in Africa, by Africans.';
export const BRAND_MISSION = 'We make tech learning practical and accessible: real projects, AI-powered skills, mentorship and a place to build, until every learner can earn from what they know. We start in Port Harcourt, and we will not stop at Port Harcourt.';

export const ABOUT_TITLE = 'About KayTech Hub | Tech Academy and Innovation Hub in Port Harcourt';
export const ABOUT_DESCRIPTION = 'KayTech Hub is a tech academy and innovation hub in Port Harcourt offering hands-on courses, mentorship, business services and a co-working space.';

export const FOUNDER_INTRO = 'Kenneth Nwankpa is the Founder and CEO of KayTech Hub, a tech academy and innovation hub in Port Harcourt.';

export const FOUNDER_SECTIONS = [
  {
    heading: 'Engineering background',
    paragraphs: [
      'Kenneth holds a degree in Chemical and Petrochemical Engineering from Rivers State University. He built his early career as a Process and Field Operator, Field Supervisor, and Panel Operator at Indorama Eleme Fertilizer and Chemical, one of Nigeria\'s largest petrochemical operations.',
    ],
  },
  {
    heading: 'Industrial automation and plant operations',
    paragraphs: [
      'Over the course of his career, he earned certifications in Industrial Automation Engineering (PLC, SCADA, instrumentation and controls), Field Production Operations, and Project Management. He played hands-on roles in the commissioning and turnaround maintenance of multiple industrial plants: high-stakes work where precision, safety, and systems thinking are non-negotiable.',
    ],
  },
  {
    heading: 'Full-stack web development and AI automation',
    paragraphs: [
      'Alongside this technical foundation in heavy industry, Kenneth built a second, complementary expertise: full-stack web development and AI automation engineering. That combination, an engineer\'s discipline for process and precision paired with hands-on software and AI-building skills, is the foundation KayTech Hub is built on.',
    ],
  },
  {
    heading: 'Why he founded KayTech Hub',
    paragraphs: [
      'The rigor he learned in the control rooms and process units of heavy industry, applied to software and AI, became the seed of KayTech Hub. What started as one engineer teaching himself to build and automate with code became a bigger question: how many other talented people in Port Harcourt have the same drive, but no accessible, practical way to build real tech skills?',
      'KayTech Hub is the answer: a tech academy and innovation hub combining hands-on courses, business services, mentorship, and a physical space to build in, all under one roof, all with the same principle that shaped his career: master the fundamentals, respect the process, and never stop building.',
    ],
  },
];

// ── JSON-LD ────────────────────────────────────────────────────────────────
// Stable @ids so /about's Organization.founder and /kenneth-nwankpa's Person
// are recognised as the same entity.
// Kenneth's public profiles (Person.sameAs). Add Facebook, X, etc. here when
// available. Keep in sync with FOUNDER_SAME_AS in server/utils/prerenderPages.js.
export const FOUNDER_SAME_AS = [
  'https://www.linkedin.com/in/kenneth-nwankpa-aa5785218',
  'https://www.instagram.com/official_devkay/',
];

export const PERSON_ID = `${SITE_URL}${FOUNDER_PATH}#person`;
export const ORGANIZATION_ID = `${SITE_URL}/#organization`;

export const personLd = () => ({
  '@context': 'https://schema.org',
  '@type': 'Person',
  '@id': PERSON_ID,
  name: FOUNDER_NAME,
  jobTitle: 'Founder and CEO',
  worksFor: { '@type': 'EducationalOrganization', '@id': ORGANIZATION_ID, name: 'KayTech Hub', url: `${SITE_URL}/` },
  url: `${SITE_URL}${FOUNDER_PATH}`,
  image: `${SITE_URL}${FOUNDER_PHOTO}`,
  alumniOf: { '@type': 'CollegeOrUniversity', name: 'Rivers State University' },
  knowsAbout: ['Web development', 'AI automation', 'Industrial automation', 'Process engineering'],
  sameAs: FOUNDER_SAME_AS,
});

export const organizationLd = () => ({
  '@context': 'https://schema.org',
  '@type': 'EducationalOrganization',
  '@id': ORGANIZATION_ID,
  name: 'KayTech Hub',
  url: `${SITE_URL}/`,
  logo: `${SITE_URL}/brand/kaytech-icon-512.png`,
  slogan: BRAND_TAGLINE,
  address: {
    '@type': 'PostalAddress',
    addressLocality: 'Port Harcourt',
    addressRegion: 'Rivers State',
    addressCountry: 'NG',
  },
  founder: { '@type': 'Person', '@id': PERSON_ID, name: FOUNDER_NAME, url: `${SITE_URL}${FOUNDER_PATH}`, sameAs: FOUNDER_SAME_AS },
});
