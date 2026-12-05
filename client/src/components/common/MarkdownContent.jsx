import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Link } from 'react-router-dom';
import { SITE_HOST } from '../../config/site';

// Hosts whose absolute URLs should be treated as in-app links (rendered as a
// react-router <Link>, same tab) rather than external ones. The old hosts stay
// so links in posts written before the move to kaytech.lt keep working.
const INTERNAL_HOSTS = [...new Set([
  SITE_HOST,
  'kaytech.lt',
  'www.kaytech.lt',
  'kaytech-hub.vercel.app',
  'kaytechhub.com',
  'www.kaytechhub.com',
])];

// Returns an in-app path ("/courses/123?x#y") for internal hrefs, or null for
// anything that should stay a regular anchor (external, mailto:, tel:, #hash).
export function toInternalPath(href = '') {
  if (!href) return null;
  if (href.startsWith('/') && !href.startsWith('//')) return href;
  try {
    const url = new URL(href);
    if (!/^https?:$/.test(url.protocol)) return null;
    const hosts = typeof window !== 'undefined' ? [...INTERNAL_HOSTS, window.location.host] : INTERNAL_HOSTS;
    if (!hosts.includes(url.host)) return null;
    return `${url.pathname}${url.search}${url.hash}` || '/';
  } catch {
    return null; // relative-without-slash, #hash, malformed — leave as-is
  }
}

function MarkdownLink({ href = '', children, node, ...rest }) {
  const internal = toInternalPath(href);
  if (internal) {
    return <Link to={internal} {...rest}>{children}</Link>;
  }
  const isWeb = /^https?:\/\//i.test(href) || href.startsWith('//');
  if (isWeb) {
    return <a href={href} target="_blank" rel="noopener noreferrer" {...rest}>{children}</a>;
  }
  return <a href={href} {...rest}>{children}</a>;
}

// Shared Markdown renderer (AI chat replies, blog posts). Raw HTML in the
// source is NOT rendered (react-markdown escapes it by default) and unsafe
// URL schemes like javascript: are stripped by its default urlTransform, so
// no dangerouslySetInnerHTML / extra sanitiser is needed. Callers can pass
// extra element overrides via `components` (e.g. animated headings).
export default function MarkdownContent({ children, className, components }) {
  return (
    <div className={className}>
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={{ a: MarkdownLink, ...components }}>
        {children || ''}
      </ReactMarkdown>
    </div>
  );
}
