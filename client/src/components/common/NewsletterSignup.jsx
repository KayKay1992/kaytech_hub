import { useId, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/axios';
import HoneypotField from './HoneypotField';
import { trackEvent } from '../../utils/analytics';

const DEFAULT_COPY = {
  compact: {
    heading: 'Get the newsletter',
    text: 'Course intakes, events and practical tech tips. No spam.',
  },
  card: {
    heading: 'Stay in the loop',
    text: 'New courses, scholarship openings, events and practical tech tips from KayTech Hub, straight to your inbox. No spam.',
  },
  // Lead magnet: same form, offering the free course-choice guide. The PDF
  // link is sent only in the Mailchimp welcome email (after double opt-in),
  // never linked from a page.
  'lead-magnet': {
    badge: 'Free guide',
    heading: 'Get the free guide: How to choose the right tech course for you',
    text: "A 7-day method for beginners. We'll email it after you confirm your address.",
    button: 'Send me the guide',
    source: 'lead-magnet-course-guide',
  },
};

// Newsletter signup (Mailchimp, double opt-in). The server adds the address
// as "pending" and Mailchimp emails a confirmation link, so nobody is
// subscribed until they click it. `source` is sent as a Mailchimp tag.
//   variant="compact": footer (always on the dark navy footer)
//   variant="card":    in-page card, theme-aware (light/dark)
//   variant="lead-magnet": card offering the free course guide (source
//                      defaults to "lead-magnet-course-guide")
// `trackingLocation` is the GA4 newsletter_signup location label
// (footer|blog|landing|home|courses). Defaults to the source when that is
// already one of those labels; pass it explicitly for the lead-magnet variant.
const TRACKING_LOCATIONS = ['footer', 'blog', 'landing', 'home', 'courses'];

export default function NewsletterSignup({ source, variant = 'card', heading, text, trackingLocation }) {
  const uid = useId();
  const [form, setForm] = useState({ email: '', consent: false, website: '' });
  const [status, setStatus] = useState('idle'); // idle | loading | success | error
  const [message, setMessage] = useState('');

  const copy = DEFAULT_COPY[variant] || DEFAULT_COPY.card;
  const resolvedSource = source || copy.source || 'footer';
  const isCard = variant !== 'compact';
  const emailId = `${uid}-email`;
  const consentId = `${uid}-consent`;
  const statusId = `${uid}-status`;

  const handleChange = (e) => {
    const { name, type, value, checked } = e.target;
    setForm((f) => ({ ...f, [name]: type === 'checkbox' ? checked : value }));
    if (status === 'error') setStatus('idle');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (status === 'loading') return;
    if (!form.consent) {
      setStatus('error');
      setMessage('Please tick the box to agree to receive emails from us.');
      return;
    }
    setStatus('loading');
    setMessage('');
    try {
      const { data } = await api.post('/newsletter/subscribe', {
        email: form.email,
        source: resolvedSource,
        consent: form.consent,
        website: form.website,
      });
      setStatus('success');
      const location = trackingLocation || (TRACKING_LOCATIONS.includes(resolvedSource) ? resolvedSource : undefined);
      if (!form.website && location) trackEvent('newsletter_signup', { location });
      setMessage(data?.message || 'Check your inbox to confirm your subscription.');
      setForm({ email: '', consent: false, website: '' });
    } catch (err) {
      setStatus('error');
      setMessage(err.response?.data?.message || "We couldn't sign you up right now. Please try again in a few minutes.");
    }
  };

  const HeadingTag = variant === 'compact' ? 'h4' : 'h2';

  return (
    <div className={`newsletter newsletter--${isCard ? 'card' : 'compact'}${variant === 'lead-magnet' ? ' newsletter--lead-magnet' : ''}`}>
      <div className="newsletter__intro">
        {isCard && <span className="badge">{copy.badge || 'Newsletter'}</span>}
        <HeadingTag className="newsletter__heading">{heading || copy.heading}</HeadingTag>
        <p className="newsletter__text">
          {text || copy.text}{' '}
          <Link to="/unsubscribe" className="newsletter__unsub">Unsubscribe any time.</Link>
        </p>
      </div>

      {status === 'success' ? (
        <p className="newsletter__status newsletter__status--success" role="status" id={statusId}>
          {message}
        </p>
      ) : (
        <form className="newsletter__form" onSubmit={handleSubmit}>
          <HoneypotField value={form.website} onChange={handleChange} />

          <div className="newsletter__row">
            <label htmlFor={emailId} className="newsletter__label">Email address</label>
            <input
              id={emailId}
              type="email"
              name="email"
              className="newsletter__input"
              placeholder="you@example.com"
              autoComplete="email"
              required
              value={form.email}
              onChange={handleChange}
              aria-invalid={status === 'error' ? 'true' : undefined}
              aria-describedby={status === 'error' ? statusId : undefined}
              disabled={status === 'loading'}
            />
            <button type="submit" className="btn btn--primary newsletter__submit" disabled={status === 'loading'}>
              {status === 'loading' ? 'Sending…' : (copy.button || 'Subscribe')}
            </button>
          </div>

          <div className="newsletter__consent">
            <input
              id={consentId}
              type="checkbox"
              name="consent"
              checked={form.consent}
              onChange={handleChange}
              required
              disabled={status === 'loading'}
            />
            <label htmlFor={consentId}>
              I agree to receive emails from KayTech Hub. I can unsubscribe at any time. See our{' '}
              <Link to="/privacy">Privacy Policy</Link>.
            </label>
          </div>

          <p
            id={statusId}
            className={`newsletter__status${status === 'error' ? ' newsletter__status--error' : ''}`}
            role={status === 'error' ? 'alert' : undefined}
            aria-live="polite"
          >
            {status === 'error' ? message : ''}
          </p>
        </form>
      )}
    </div>
  );
}
