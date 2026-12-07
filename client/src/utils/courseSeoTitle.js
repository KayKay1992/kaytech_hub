// "<Course name> Course in Port Harcourt | KayTech Hub", kept under 60
// characters where possible: if the full pattern is too long the brand
// suffix is dropped first (the location keyword matters more to search).
// Mirrored in server/utils/prerenderPages.js (courseSeoTitle) — keep the
// two in sync so crawlers and visitors see the same title.
const SITE_NAME = 'KayTech Hub';
const MAX_LENGTH = 60;

export default function courseSeoTitle(courseTitle = '') {
  const name = courseTitle.trim();
  const withCourse = /\bcourse$/i.test(name) ? name : `${name} Course`;
  const withCity = /port harcourt/i.test(name) ? withCourse : `${withCourse} in Port Harcourt`;
  const full = `${withCity} | ${SITE_NAME}`;
  return full.length <= MAX_LENGTH ? full : withCity;
}
