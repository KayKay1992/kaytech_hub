const crypto = require('crypto');
const { getMailchimpConfig } = require('../config/mailchimp');

const SOURCES = ['footer', 'blog', 'landing', 'home', 'registration', 'lead-magnet-course-guide'];
// Pragmatic format check (one @, a dot in the domain, no spaces). Mailchimp
// runs its own stricter validation and we map its rejection below.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const SUPPORT_EMAIL = 'hello@kaytech.lt';

const blockedMessage = `This address was unsubscribed before, so we can't re-add it automatically. Please email ${SUPPORT_EMAIL} and we'll sort it out.`;
const GENERIC_ERROR = "We couldn't sign you up right now. Please try again in a few minutes.";
const PENDING_MESSAGE = "You're already on the list. If you haven't confirmed yet, check your inbox for our confirmation email.";
const LEAD_MAGNET_TAG = 'lead-magnet-course-guide';

// Mailchimp error details often echo the submitted address. Strip any email
// before logging: never log a full email (or the key / auth header).
const redactEmails = (text) => String(text || '').replace(/[^\s@"']+@[^\s@"']+/g, '<email>');

const mcFetch = (url, headers, options = {}) =>
  fetch(url, { ...options, headers, signal: AbortSignal.timeout(10000) });

// Message for a contact who is already SUBSCRIBED. The guide message is only
// used when the tag was actually added now (that's what fires the Mailchimp
// welcome automation). If they already had the tag, adding it again won't
// re-send anything, so say so instead.
const subscribedMessage = (tag, { alreadyTagged }) => {
  if (tag !== LEAD_MAGNET_TAG) return "You're already on the list.";
  return alreadyTagged
    ? "You're already on the list, and we've already sent you the guide. Check your inbox (and spam folder) for it."
    : "You're already on the list. We've sent the guide to your inbox.";
};

// POST /api/newsletter/subscribe — public, no login. The honeypot and rate
// limit run as middleware in the route file.
//   1. Look the contact up (GET /members/{md5(lowercase email)}).
//   2. Not found → add as "pending" with the source tag, so Mailchimp sends
//      its double opt-in email and nobody is subscribed until they confirm.
//   3. Found & SUBSCRIBED → add the source tag to the existing contact
//      (status untouched), so tag-based automations (e.g. the guide email) run.
//   4. Found & anything else (pending, unsubscribed, cleaned, archived,
//      transactional) → no tag, no status change; existing messages.
// The lookup comes first because POSTing an archived contact would
// un-archive it, i.e. change its status.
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
  const subscriberHash = crypto.createHash('md5').update(normalizedEmail).digest('hex');
  const memberUrl = `${listUrl}/${subscriberHash}`;

  try {
    // 1. Lookup
    const lookup = await mcFetch(`${memberUrl}?fields=status,tags`, headers);
    if (lookup.ok) {
      const member = await lookup.json().catch(() => ({}));
      return await handleExistingMember({ res, member, tag, memberUrl, headers });
    }
    if (lookup.status !== 404) {
      const body = await lookup.json().catch(() => ({}));
      console.error('[newsletter] Mailchimp lookup error', lookup.status, body.title || '', redactEmails(body.detail).slice(0, 300));
      return res.status(502).json({ message: GENERIC_ERROR });
    }

    // 2. New contact → pending (double opt-in)
    const mcRes = await mcFetch(listUrl, headers, {
      method: 'POST',
      body: JSON.stringify({ email_address: normalizedEmail, status: 'pending', tags: [tag] }),
    });
    if (mcRes.ok) {
      return res.status(201).json({ status: 'pending', message: 'Check your inbox to confirm your subscription.' });
    }

    const body = await mcRes.json().catch(() => ({}));
    const title = String(body.title || '');
    const detail = String(body.detail || '');

    // Race: created between our lookup and the POST. Don't touch it.
    if (title === 'Member Exists') {
      return res.status(200).json({ status: 'exists', message: "You're already on the list." });
    }
    // Permanently deleted / compliance-blocked addresses can't be re-added
    // via the API; Mailchimp wants them to re-subscribe themselves.
    if (title === 'Forgotten Email Not Subscribed' || title === 'Member In Compliance State'
        || /compliance|unsubscribed|permanently deleted/i.test(detail)) {
      return res.status(409).json({ status: 'blocked', message: blockedMessage });
    }
    if (title === 'Invalid Resource' && /fake|invalid|looks/i.test(detail)) {
      return res.status(400).json({ message: 'Please enter a valid email address.' });
    }

    console.error('[newsletter] Mailchimp error', mcRes.status, title, redactEmails(detail).slice(0, 300));
    return res.status(502).json({ message: GENERIC_ERROR });
  } catch (err) {
    console.error('[newsletter] Mailchimp request failed:', err.name, redactEmails(err.message));
    return res.status(502).json({ message: GENERIC_ERROR });
  }
};

const handleExistingMember = async ({ res, member, tag, memberUrl, headers }) => {
  const status = member.status;

  if (status === 'subscribed') {
    const alreadyTagged = Array.isArray(member.tags) && member.tags.some((t) => t && t.name === tag);
    if (!alreadyTagged) {
      const tagRes = await mcFetch(`${memberUrl}/tags`, headers, {
        method: 'POST',
        body: JSON.stringify({ tags: [{ name: tag, status: 'active' }] }),
      });
      if (!tagRes.ok) {
        const body = await tagRes.json().catch(() => ({}));
        console.error('[newsletter] Mailchimp tag error', tagRes.status, body.title || '', redactEmails(body.detail).slice(0, 300));
        // Still subscribed, but don't claim the guide was sent.
        return res.status(200).json({
          status: 'exists',
          message: tag === LEAD_MAGNET_TAG
            ? "You're already on the list, but we couldn't send the guide just now. Please try again in a few minutes."
            : "You're already on the list.",
        });
      }
    }
    return res.status(200).json({ status: 'exists', message: subscribedMessage(tag, { alreadyTagged }) });
  }

  if (status === 'pending') {
    return res.status(200).json({ status: 'exists', message: PENDING_MESSAGE });
  }
  if (status === 'unsubscribed' || status === 'cleaned' || status === 'archived') {
    return res.status(409).json({ status: 'blocked', message: blockedMessage });
  }
  // transactional or anything unexpected: leave it alone.
  return res.status(200).json({ status: 'exists', message: "You're already on the list." });
};

module.exports = { subscribe };
