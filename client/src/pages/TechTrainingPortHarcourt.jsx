import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen } from 'lucide-react';
import api from '../api/axios';
import SEO from '../components/common/SEO';
import PageHeader from '../components/common/PageHeader';
import Reveal from '../components/common/Reveal';
import EmptyState from '../components/common/EmptyState';
import CourseCard from '../components/courses/CourseCard';
import NewsletterSignup from '../components/common/NewsletterSignup';
import { SITE_URL } from '../config/site';
import {
  PAGE_PATH, PAGE_TITLE, PAGE_DESCRIPTION, AUDIENCES, LEARNING_STEPS, FAQS, faqPageLd,
} from '../content/techTrainingPortHarcourt';

// Placeholder for facts not confirmed yet (a FAQ's `todo` in
// src/content/techTrainingPortHarcourt.js). Development only:
// import.meta.env.DEV is a build-time constant, so a production build drops
// this entirely and a missing answer can never show to visitors.
function Todo({ children }) {
  if (!import.meta.env.DEV) return null;
  return <p><mark className="seo-todo">TODO: {children}</mark></p>;
}

const breadcrumbLd = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
    { '@type': 'ListItem', position: 2, name: PAGE_TITLE, item: `${SITE_URL}${PAGE_PATH}` },
  ],
};

export default function TechTrainingPortHarcourt() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/courses')
      .then((res) => setCourses(res.data.courses))
      .catch(() => setCourses([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <>
      <SEO title={PAGE_TITLE} description={PAGE_DESCRIPTION} jsonLd={[faqPageLd(), breadcrumbLd]} />

      <PageHeader
        eyebrow="KayTech Academy — Port Harcourt"
        title={PAGE_TITLE}
        description="Practical, job-ready tech courses taught in person in Port Harcourt — with AI skills built into every course."
      >
        <div className="local-landing__actions">
          <a href="#courses" className="btn btn--primary btn--lg">See Courses</a>
          <Link to="/contact" className="btn btn--ghost btn--lg">Ask a Question</Link>
        </div>
      </PageHeader>

      <section className="section section--flush-top">
        <Reveal as="div" className="section__header">
          <span className="badge">Who it's for</span>
          <h2>Who Our Training Is For</h2>
        </Reveal>
        <div className="card-grid">
          {AUDIENCES.map((item, i) => (
            <Reveal as="div" className="card" key={item.title} index={i}>
              <h3>{item.title}</h3>
              <p>{item.detail}</p>
              {item.link && <Link to={item.link.to} className="local-landing__link">{item.link.label} &rarr;</Link>}
            </Reveal>
          ))}
        </div>
      </section>

      <section className="section section--muted" id="courses">
        <Reveal as="div" className="section__header">
          <span className="badge">Courses</span>
          <h2>Courses Available in Port Harcourt</h2>
          <p>Open any course to see its curriculum, requirements, fee and upcoming cohorts.</p>
        </Reveal>
        {loading ? (
          <p>Loading courses...</p>
        ) : courses.length === 0 ? (
          <EmptyState icon={BookOpen} title="New courses coming soon" message="Check back shortly — our next courses are being lined up." />
        ) : (
          <div className="course-grid">
            {courses.map((course, i) => <CourseCard course={course} index={i} key={course._id} />)}
          </div>
        )}
        <div className="courses-overview__more">
          <Link to="/courses" className="btn btn--ghost">All courses</Link>
        </div>
      </section>

      <section className="section">
        <Reveal as="div" className="section__header">
          <span className="badge">How it works</span>
          <h2>How Learning Works</h2>
        </Reveal>
        <div className="card-grid">
          {LEARNING_STEPS.map((step, i) => (
            <Reveal as="div" className="card" key={step.title} index={i}>
              <span className="local-landing__tag">{step.tag}</span>
              <h3>{step.title}</h3>
              <p>{step.detail}</p>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="section section--muted">
        <Reveal as="div" className="section__header">
          <span className="badge">FAQ</span>
          <h2>Frequently Asked Questions</h2>
        </Reveal>
        <div className="faq-list">
          {FAQS.map((faq, i) => (
            <Reveal as="details" className="faq-item" key={faq.question} index={i}>
              <summary>{faq.question}</summary>
              <p>{faq.answer}</p>
              {faq.todo && <Todo>{faq.todo}</Todo>}
            </Reveal>
          ))}
        </div>
      </section>

      <Reveal as="section" className="section newsletter-section">
        <NewsletterSignup
          source="landing"
          variant="card"
          heading="Not ready to register yet?"
          text="Get new Port Harcourt course intakes, scholarship openings and free events in your inbox. No spam."
        />
      </Reveal>

      <Reveal as="section" className="cta">
        <span className="badge badge--on-dark">Register</span>
        <h2>Ready to start learning in Port Harcourt?</h2>
        <p>Choose a course and register your interest. Our team will follow up with the next steps.</p>
        <a href="#courses" className="btn btn--primary btn--lg">Choose a Course to Register</a>
      </Reveal>
    </>
  );
}
