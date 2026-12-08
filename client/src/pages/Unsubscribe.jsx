import { Link } from 'react-router-dom';
import { MailX } from 'lucide-react';
import SEO from '../components/common/SEO';
import Reveal from '../components/common/Reveal';

const SUPPORT_EMAIL = 'hello@kaytech.lt';

// Help page only. There is deliberately no API unsubscribe endpoint: anyone
// could unsubscribe someone else with it. The legal mechanism is the
// unsubscribe link Mailchimp puts at the bottom of every campaign.
export default function Unsubscribe() {
  return (
    <section className="section not-found unsubscribe-page">
      <SEO
        title="Unsubscribe"
        description="How to unsubscribe from the KayTech Hub email newsletter."
        noindex
      />
      <Reveal as="div" className="not-found__inner">
        <span className="not-found__icon">
          <MailX size={36} aria-hidden="true" />
        </span>
        <h1>Unsubscribe from our emails</h1>
        <p>
          Use the unsubscribe link at the bottom of any email we send. If you have trouble, email{' '}
          <a href={`mailto:${SUPPORT_EMAIL}?subject=Unsubscribe`}>{SUPPORT_EMAIL}</a> and we will remove you.
        </p>
        <div className="hero__actions">
          <a href={`mailto:${SUPPORT_EMAIL}?subject=Unsubscribe`} className="btn btn--primary">Email {SUPPORT_EMAIL}</a>
          <Link to="/privacy" className="btn btn--ghost">Privacy Policy</Link>
        </div>
      </Reveal>
    </section>
  );
}
