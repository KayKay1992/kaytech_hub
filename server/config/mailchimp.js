// Mailchimp config — server-only. The API key must never reach the client
// (no VITE_ prefix, never echoed in a response or log).
//
// Canonical names: MAILCHIMP_API_KEY, MAILCHIMP_AUDIENCE_ID,
// MAILCHIMP_SERVER_PREFIX (optional). The older names MAILCHIMP_API and
// AUDIENCE_ID are still read as a fallback so an existing .env keeps working.
const clean = (v) => (typeof v === 'string' ? v.trim().replace(/^["']|["']$/g, '') : '');

const getMailchimpConfig = () => {
  const apiKey = clean(process.env.MAILCHIMP_API_KEY) || clean(process.env.MAILCHIMP_API);
  const audienceId = clean(process.env.MAILCHIMP_AUDIENCE_ID) || clean(process.env.AUDIENCE_ID);
  // The data-centre prefix is the part of the key after the last hyphen
  // (e.g. "...-us9" → "us9") unless it's set explicitly.
  const derivedPrefix = apiKey.includes('-') ? apiKey.slice(apiKey.lastIndexOf('-') + 1) : '';
  const serverPrefix = clean(process.env.MAILCHIMP_SERVER_PREFIX) || derivedPrefix;

  const configured = Boolean(apiKey && audienceId && /^[a-z]+\d+$/i.test(serverPrefix));
  return { apiKey, audienceId, serverPrefix, configured };
};

module.exports = { getMailchimpConfig };
