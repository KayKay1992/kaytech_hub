import api from '../api/axios';
import { trackEvent } from './analytics';

// Optional newsletter opt-in on registration forms. Call ONLY after the
// registration request has succeeded and ONLY if the opt-in box was ticked.
// Fire-and-forget: never awaited by the caller, and every failure (network,
// 429 rate limit, Mailchimp error) is swallowed so it can never block, delay
// or fail registration. Reuses POST /api/newsletter/subscribe, which adds the
// contact as "pending" so Mailchimp's double opt-in email confirms it.
export function subscribeAfterRegistration(email) {
  if (!email) return;
  api
    .post('/newsletter/subscribe', { email, source: 'registration', consent: true, website: '' })
    .then(() => trackEvent('newsletter_signup', { location: 'register' }))
    .catch(() => {});
}
