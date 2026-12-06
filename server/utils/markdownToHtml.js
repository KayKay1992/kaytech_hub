// Minimal, safe Markdown → HTML for crawler prerendering (blog posts).
// Supports what admins actually write: ## / ### headings, paragraphs,
// bullet + numbered lists, > blockquotes, **bold**, *italic*, `code`,
// [text](url) links and bare URLs. Every character of source text is
// HTML-escaped BEFORE any markup is added, and link URLs are restricted
// to http(s), mailto, tel and site-relative paths, so stored content can
// never inject markup or script.
//
// Mirrors the client's rendering rule for older plain-text posts: each
// line that isn't part of a list/quote is its own paragraph.

const escapeHtml = (value = '') => String(value)
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#39;');

const safeHref = (url) => {
  const trimmed = url.trim();
  if (/^(https?:\/\/|mailto:|tel:)/i.test(trimmed)) return trimmed;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed;
  return null;
};

// Runs on already-escaped text.
const inline = (escaped) => escaped
  .replace(/`([^`]+)`/g, '<code>$1</code>')
  .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (match, text, url) => {
    // url is escaped too; &amp; inside it is fine as an attribute value.
    const href = safeHref(url.replace(/&amp;/g, '&'));
    return href ? `<a href="${escapeHtml(href)}">${text}</a>` : text;
  })
  .replace(/(^|[\s(])(https?:\/\/[^\s<)]+)/g, '$1<a href="$2">$2</a>')
  .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
  .replace(/__([^_]+)__/g, '<strong>$1</strong>')
  .replace(/(^|[^*\w])\*([^*\s][^*]*?)\*(?!\w)/g, '$1<em>$2</em>');

function markdownToHtml(markdown = '') {
  const lines = String(markdown).replace(/\r\n?/g, '\n').split('\n');
  const out = [];
  let list = null; // 'ul' | 'ol'
  let inFence = false;
  let fence = [];

  const closeList = () => {
    if (list) out.push(`</${list}>`);
    list = null;
  };

  lines.forEach((raw) => {
    if (/^\s*(```|~~~)/.test(raw)) {
      if (inFence) {
        out.push(`<pre><code>${escapeHtml(fence.join('\n'))}</code></pre>`);
        fence = [];
      } else {
        closeList();
      }
      inFence = !inFence;
      return;
    }
    if (inFence) { fence.push(raw); return; }

    const line = raw.trim();
    if (!line) { closeList(); return; }

    const heading = line.match(/^(#{1,6})\s+(.*)$/);
    if (heading) {
      closeList();
      // A post's own "# Title" would compete with the page <h1>; demote it.
      const level = Math.min(Math.max(heading[1].length, 2), 6);
      out.push(`<h${level}>${inline(escapeHtml(heading[2]))}</h${level}>`);
      return;
    }

    const bullet = line.match(/^[-*+]\s+(.*)$/);
    const numbered = line.match(/^\d+[.)]\s+(.*)$/);
    if (bullet || numbered) {
      const type = bullet ? 'ul' : 'ol';
      if (list !== type) { closeList(); out.push(`<${type}>`); list = type; }
      out.push(`<li>${inline(escapeHtml((bullet || numbered)[1]))}</li>`);
      return;
    }

    closeList();
    if (/^>/.test(line)) {
      out.push(`<blockquote><p>${inline(escapeHtml(line.replace(/^>\s?/, '')))}</p></blockquote>`);
      return;
    }
    if (/^(-{3,}|\*{3,})$/.test(line)) { out.push('<hr />'); return; }
    out.push(`<p>${inline(escapeHtml(line))}</p>`);
  });

  if (inFence) out.push(`<pre><code>${escapeHtml(fence.join('\n'))}</code></pre>`);
  closeList();
  return out.join('\n');
}

module.exports = { markdownToHtml, escapeHtml };
