import type { ViewReply } from '../types';

// Arabic combining marks (tashkeel, dagger alef, Quranic marks) and tatweel.
const MARKS = /[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;

/**
 * Normalizes text for matching: lower-case, strips diacritics/tatweel, folds common Arabic letter
 * variants (أ إ آ ٱ→ا, ى→ي, ة→ه, ؤ→و, ئ→ي) and converts Arabic-Indic digits to ASCII.
 */
export function normalizeSearch(input: string): string {
  return input.normalize('NFKC').toLocaleLowerCase()
    .replace(MARKS, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
    .replace(/[٠-٩]/g, d => String(d.charCodeAt(0) - 0x0660)).replace(/[۰-۹]/g, d => String(d.charCodeAt(0) - 0x06f0))
    .replace(/\s+/g, ' ').trim();
}

export interface IndexEntry { reply: ViewReply; code: string; bare: string; title: string; category: string; keywords: string; text: string }

export function buildIndex(replies: ViewReply[]): IndexEntry[] {
  return replies.map(reply => {
    const code = normalizeSearch(reply.code);
    return { reply, code, bare: code.replace(/^\//, ''), title: normalizeSearch(reply.title), category: normalizeSearch(reply.category), keywords: normalizeSearch((reply.keywords || []).join(' ')), text: normalizeSearch(reply.text) };
  });
}

const wordStart = (field: string, token: string) => field.startsWith(token) || field.includes(' ' + token);

/** Score of one token against one reply; 0 means the token does not match anywhere. */
function scoreToken(e: IndexEntry, token: string): number {
  const bare = token.replace(/^\//, '');
  let s = 0;
  if (e.code === token || (bare && e.bare === bare)) s = 400;
  else if (e.code.startsWith(token) || (bare && e.bare.startsWith(bare))) s = 220;
  else if (e.code.includes(token) || (bare && e.bare.includes(bare))) s = 120;
  if (e.title === token) s = Math.max(s, 300);
  else if (wordStart(e.title, token)) s = Math.max(s, 90);
  else if (e.title.includes(token)) s = Math.max(s, 60);
  if (wordStart(e.keywords, token)) s = Math.max(s, 55);
  else if (e.keywords.includes(token)) s = Math.max(s, 45);
  if (e.category.includes(token)) s = Math.max(s, 20);
  if (e.text.includes(token)) s = Math.max(s, 12);
  return s;
}

const naturalCode = (a: ViewReply, b: ViewReply) => a.code.localeCompare(b.code, undefined, { numeric: true });

/** Default browsing order: pinned first, then favorites, then shortcut code. */
export function browseOrder(pinned: ReadonlySet<string>) {
  return (a: ViewReply, b: ViewReply) => Number(pinned.has(b.id)) - Number(pinned.has(a.id)) || Number(b.favorite) - Number(a.favorite) || naturalCode(a, b);
}

/**
 * Filters and ranks replies for a query. Every whitespace-separated word must match somewhere
 * (code, title, category, keywords or text), in any order, so everything the old whole-phrase
 * substring search matched is still matched. Exact/prefix code and title matches rank first.
 * An empty query returns the entries in browsing order.
 */
export function rankEntries(entries: IndexEntry[], query: string, pinned: ReadonlySet<string>): IndexEntry[] {
  const q = normalizeSearch(query);
  const order = browseOrder(pinned);
  if (!q) return [...entries].sort((a, b) => order(a.reply, b.reply));
  const tokens = q.split(' ');
  const bare = q.replace(/^\//, '');
  const scored: { e: IndexEntry; score: number }[] = [];
  for (const e of entries) {
    let score = 0; let ok = true;
    for (const t of tokens) { const s = scoreToken(e, t); if (!s) { ok = false; break; } score += s; }
    if (!ok) continue;
    if (tokens.length > 1) { if (e.title.includes(q)) score += 120; else if (e.text.includes(q)) score += 40; }
    if (e.code === q || (bare && e.bare === bare)) score += 500;
    scored.push({ e, score });
  }
  return scored.sort((a, b) => b.score - a.score || order(a.e.reply, b.e.reply)).map(x => x.e);
}
