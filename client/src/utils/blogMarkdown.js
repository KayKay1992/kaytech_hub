// Helpers for BlogPost.content, which is stored as Markdown text.

// Classify a line so we know which Markdown structures span multiple lines.
const lineKind = (line) => {
  if (/^\s*(```|~~~)/.test(line)) return 'fence';
  if (/^\s*(=+|-+)\s*$/.test(line)) return 'setext';
  if (/^\s*([-*+]|\d+[.)])\s+/.test(line)) return 'list';
  if (/^\s*\|/.test(line)) return 'table';
  if (/^\s*>/.test(line)) return 'quote';
  return 'text';
};

// Older posts were written as plain text where every line break meant a new
// paragraph (the old renderer split on "\n"). In Markdown a single newline
// just joins lines into one paragraph, so without this those posts would
// collapse into walls of text. We insert a blank line between consecutive
// lines EXCEPT where Markdown needs them adjacent: list items, table rows,
// blockquote lines, indented (nested) lines, setext underlines and anything
// inside a fenced code block. The stored content itself is never changed.
export function normalizeLineBreaks(markdown = '') {
  const lines = markdown.replace(/\r\n?/g, '\n').split('\n');
  const out = [];
  let inFence = false;

  lines.forEach((line, i) => {
    out.push(line);
    if (lineKind(line) === 'fence') inFence = !inFence;
    const next = lines[i + 1];
    if (inFence || next === undefined || !line.trim() || !next.trim()) return;

    const a = lineKind(line);
    const b = lineKind(next);
    if (a === 'fence' || b === 'fence') return;
    if (b === 'setext') return;
    if (/^( {2,}|\t)/.test(next)) return;
    if (a === b && a !== 'text') return;
    out.push('');
  });

  return out.join('\n');
}

// Plain-text version for excerpts and <meta name="description">.
export function stripMarkdown(markdown = '') {
  return markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^\s{0,3}#{1,6}\s+/gm, '')
    .replace(/^\s*>\s?/gm, '')
    .replace(/^\s*([-*+]|\d+[.)])\s+/gm, '')
    .replace(/(\*\*|__|~~|`)/g, '')
    .replace(/(^|\W)[*_](\S[^*_]*?)[*_](?=\W|$)/g, '$1$2')
    .replace(/\s+/g, ' ')
    .trim();
}

export function excerpt(markdown = '', max = 160) {
  const text = stripMarkdown(markdown);
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}

// A post's summary: the admin-written excerpt when set (max 200 chars, shown
// whole), otherwise the auto-generated excerpt from the Markdown content.
// Mirrors blogSummary() in server/utils/prerenderPages.js.
export const EXCERPT_MAX_LENGTH = 200;
export function postSummary(post, max = 160) {
  return post?.excerpt?.trim() || excerpt(post?.content, max);
}
