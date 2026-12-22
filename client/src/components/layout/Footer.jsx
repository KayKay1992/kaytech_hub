import { Link } from 'react-router-dom';
import NewsletterSignup from '../common/NewsletterSignup';
import { BRAND_TAGLINE } from '../../content/founder';

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="site-footer__inner">
        <div className="site-footer__brand">
          {/* Footer is Ink Navy in both themes, so always the dark-background logo. */}
          <img src="/brand/kaytech-logo-primary-dark.svg" alt="KayTech Hub" width="173" height="56" className="site-footer__logo" loading="lazy" />
          <p>Academy, Hub and Space — one place to learn, grow, and work.</p>
          <p>{BRAND_TAGLINE}</p>
        </div>

        <div className="site-footer__links">
          <div>
            <h4>Explore</h4>
            <Link to="/courses">Courses</Link>
            <Link to="/tech-training-port-harcourt">Tech Training in Port Harcourt</Link>
            <Link to="/scholarships">Scholarships</Link>
            <Link to="/services">Services</Link>
            <Link to="/mentorship">Mentorship</Link>
            <Link to="/space">Space</Link>
          </div>
          <div>
            <h4>Company</h4>
            <Link to="/about">About</Link>
            <Link to="/kenneth-nwankpa">Founder: Kenneth Nwankpa</Link>
            <Link to="/blog">Blog</Link>
            <Link to="/events">Events</Link>
            <Link to="/careers">Careers</Link>
            <Link to="/contact">Contact</Link>
          </div>
          <div>
            <h4>Legal</h4>
            <Link to="/terms">Terms of Service</Link>
            <Link to="/privacy">Privacy Policy</Link>
          </div>
        </div>

        <NewsletterSignup source="footer" variant="compact" />
      </div>

      <div className="site-footer__bottom">
        &copy; {new Date().getFullYear()} KayTech Hub. All rights reserved.
      </div>
    </footer>
  );
}
