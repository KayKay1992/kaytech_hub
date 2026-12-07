// Copy for /tech-training-port-harcourt. Every statement here reflects
// something the app actually does. Anything not yet known can be added as a
// `todo` on a FAQ: an amber TODO marker in development only (never in a
// production build or the crawler prerender), always left out of JSON-LD.
//
// Mirrored in server/utils/prerenderPages.js (TECH_TRAINING_*) for the
// crawler prerender — keep the two in sync when editing.

export const PAGE_PATH = '/tech-training-port-harcourt';
export const PAGE_TITLE = 'Tech Training in Port Harcourt';
export const PAGE_DESCRIPTION = 'Practical, in-person tech training in Port Harcourt at KayTech Hub — job-ready courses with AI skills built in, real projects and instructor feedback.';

export const AUDIENCES = [
  {
    title: 'Students and recent graduates',
    detail: 'Build practical, portfolio-ready skills alongside (or straight after) your studies.',
  },
  {
    title: 'Working professionals',
    detail: 'Add tech and AI skills you can use in your current role, without starting over.',
  },
  {
    title: 'Career changers',
    detail: 'Start from the level you are at — you tell us your experience when you register.',
  },
  {
    title: 'Teams and organisations',
    detail: 'Need training for a whole team? Request corporate training tailored to your company.',
    link: { to: '/corporate-training', label: 'Corporate training' },
  },
];

export const LEARNING_STEPS = [
  {
    tag: 'in_person',
    title: 'Classes in Port Harcourt',
    detail: 'You learn in physical class sessions at KayTech Hub, in a cohort with other students, and attendance is taken every session.',
  },
  {
    tag: 'build()',
    title: 'Practical projects',
    detail: 'Coding exercises, assignments and real projects, reviewed and graded by your instructor. No passive video lectures.',
  },
  {
    tag: 'ai_skills',
    title: 'AI skills in every course',
    detail: 'Every course bundles AI skills you can use on the job, and students get an AI Tutor in their dashboard for help with concepts.',
  },
  {
    tag: 'community',
    title: 'Support after class',
    detail: 'Lesson notes and resources in your student dashboard, a Student Forum while you learn, and an Alumni Forum once you finish.',
  },
];

export const FAQS = [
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

// FAQPage JSON-LD — only the confirmed answer text, never the TODO notes.
export const faqPageLd = () => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: FAQS.map((f) => ({
    '@type': 'Question',
    name: f.question,
    acceptedAnswer: { '@type': 'Answer', text: f.answer },
  })),
});
