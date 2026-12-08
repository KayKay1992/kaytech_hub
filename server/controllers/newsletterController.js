const crypto = require('crypto');
const { getMailchimpConfig } = require('../config/mailchimp');

const SOURCES = ['footer', 'blog', 'landing', 'home', 'registration'];
// Pragmatic format check (one @, a dot in the domain, no spaces). Mailchimp
// runs its own stricter validation and we map its rejection below.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const SUPPORT_EMAIL = 'hello@kaytech.lt';

const blockedMessage = `This address was unsubscribed before, so we can't re-add it automatically. Please email ${SUPPORT_EMAIL} and we'll sort it out.`;
const GENERIC_ERROR = "We couldn't sign you up right now. Please try again in a few minutes.";

// Returns the contact's Mailchimp status (subscribed, pending, unsubscribed,
// cleaned...) or null if the lookup fails.
const getMemberStatus = async (listUrl, headers, email) => {
  try {
    const hash = crypto.createHash('md5').update(email).digest('hex');
    const r = await fetch(`${listUrl}/${hash}?fields=status`, { headers, signal: AbortSignal.timeout(10000) });
    if (!r.ok) return null;
    const data = await r.json();
    return data.status || null;
  } catch {
    return null;
  }
};

// POST /api/newsletter/subscribe — public, no login. The honeypot and rate
// limit run as middleware in the route file. Adds the email to the Mailchimp
// audience as "pending", so Mailchimp itself sends the double opt-in email
// and nobody is subscribed until they click it.
const subscribe = async (req, res) => {
  const { email, source, consent } = req.body || {};

  const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  if (!normalizedEmail || normalizedEmail.length > 254 || !EMAIL_RE.test(normalizedEmail)) {
    return res.status(400).json({ message: 'Please enter a valid email address.' });
  }
  if (consent !== true) {
    return res.status(400).json({ message: 'Please tick the box to agree to receive emails from us.' });
  }
  const tag = SOURCES.includes(source) ? source : 'website';

  const { apiKey, audienceId, serverPrefix, configured } = getMailchimpConfig();
  if (!configured) {
    console.error('[newsletter] Mailchimp is not configured (check MAILCHIMP_API_KEY / MAILCHIMP_AUDIENCE_ID).');
    return res.status(503).json({ message: GENERIC_ERROR });
  }

  const listUrl = `https://${serverPrefix}.api.mailchimp.com/3.0/lists/${encodeURIComponent(audienceId)}/members`;
  const headers = {
    Authorization: `Basic ${Buffer.from(`kaytech:${apiKey}`).toString('base64')}`,
    'Content-Type': 'application/json',
  };

  let mcRes;
  let body = {};
  try {
    mcRes = await fetch(listUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify({ email_address: normalizedEmail, status: 'pending', tags: [tag] }),
      signal: AbortSignal.timeout(10000),
    });
    body = await mcRes.json().catch(() => ({}));
  } catch (err) {
    console.error('[newsletter] Mailchimp request failed:', err.name, err.message);
    return res.status(502).json({ message: GENERIC_ERROR });
  }

  if (mcRes.ok) {
    return res.status(201).json({ status: 'pending', message: 'Check your inbox to confirm your subscription.' });
  }

  const title = String(body.title || '');
  const detail = String(body.detail || '');

  if (title === 'Member Exists') {
    // Mailchimp says "Member Exists" for subscribed, pending AND unsubscribed
    // or cleaned contacts. Look the contact up so an unsubscribed person is
    // pointed to us instead of being told they're on the list.
    const memberStatus = await getMemberStatus(listUrl, headers, normalizedEmail);
    if (memberStatus === 'unsubscribed' || memberStatus === 'cleaned') {
      return res.status(409).json({ status: 'blocked', message: blockedMessage });
    }
    return res.status(200).json({
      status: 'exists',
      message: memberStatus === 'pending'
        ? "You're already on the list. If you haven't confirmed yet, check your inbox for our confirmation email."
        : "You're already on the list.",
    });
  }
  // Previously unsubscribed / cleaned / compliance-blocked addresses can't be
  // re-added via the API; Mailchimp wants them to re-subscribe themselves.
  if (title === 'Forgotten Email Not Subscribed' || title === 'Member In Compliance State'
      || /compliance|unsubscribed|permanently deleted/i.test(detail)) {
    return res.status(409).json({ status: 'blocked', message: blockedMessage });
  }
  if (title === 'Invalid Resource' && /fake|invalid|looks/i.test(detail)) {
    return res.status(400).json({ message: 'Please enter a valid email address.' });
  }

  // Log enough to debug, never the key or the auth header.
  console.error('[newsletter] Mailchimp error', mcRes.status, title, detail.slice(0, 300));
  return res.status(502).json({ message: GENERIC_ERROR });
};

module.exports = { subscribe };
