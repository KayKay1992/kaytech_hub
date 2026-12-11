import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import SEO from '../components/common/SEO';
import PageHeader from '../components/common/PageHeader';
import CourseCard from '../components/courses/CourseCard';
import Reveal from '../components/common/Reveal';
import NewsletterSignup from '../components/common/NewsletterSignup';

export default function Courses() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/courses')
      .then((res) => setCourses(res.data.courses))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load courses'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <>
      <SEO
        title="Courses"
        description="Explore practical, job-ready tech courses at KayTech Academy — every course bundles real AI skills you can use on the job."
      />
      <PageHeader
        eyebrow="KayTech Academy"
        title="Courses"
        description="Practical, job-ready tech courses — every course bundles AI skills."
        backTo="/"
        backLabel="Back to Home"
      />

      <section className="section section--flush-top">
        <p className="courses-seo-link">
          Classes hold in person in Port Harcourt — <Link to="/tech-training-port-harcourt">how our tech training works</Link>.
        </p>
        {error && <p className="form-error">{error}</p>}
        {loading ? (
          <p>Loading courses...</p>
        ) : courses.length === 0 ? (
          <p>No courses published yet — check back soon.</p>
        ) : (
          <div className="course-grid">
            {courses.map((course, i) => (
              <CourseCard course={course} index={i} key={course._id} />
            ))}
          </div>
        )}
      </section>

      <Reveal as="section" className="section newsletter-section">
        <NewsletterSignup variant="lead-magnet" trackingLocation="courses" />
      </Reveal>
    </>
  );
}
