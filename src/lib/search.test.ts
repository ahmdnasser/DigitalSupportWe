import { describe, expect, it } from 'vitest';
import seed from '../data/replies.json';
import { expandedReplies } from '../data/expandedReplies';
import type { Reply, ViewReply } from '../types';
import { buildIndex, normalizeSearch, rankEntries } from './search';

// The app overrides the seed's `favorite` flag with the workspace's own favorites, so start from none.
const all: ViewReply[] = ([...seed as Reply[], ...expandedReplies]).map(r => ({ ...r, favorite: false, isPublic: true, hasOverride: false }));
const index = buildIndex(all);
const none = new Set<string>();
const codes = (q: string, pinned: Set<string> = none) => rankEntries(index, q, pinned).map(e => e.reply.code);
// The previous implementation: the whole trimmed query as one substring of the combined fields.
const legacy = (q: string) => { const n = q.trim().toLocaleLowerCase(); return all.filter(r => !n || `${r.code} ${r.title} ${r.category} ${r.text} ${(r.keywords || []).join(' ')}`.toLocaleLowerCase().includes(n)).map(r => r.code); };

describe('Arabic normalization', () => {
  it('folds alef, yeh, teh marbuta and hamza variants', () => {
    expect(normalizeSearch('أهلاً')).toBe(normalizeSearch('اهلا'));
    expect(normalizeSearch('إنترنت')).toBe('انترنت');
    expect(normalizeSearch('مدرسة')).toBe(normalizeSearch('مدرسه'));
    expect(normalizeSearch('على')).toBe(normalizeSearch('علي'));
    expect(normalizeSearch('مسؤول')).toBe(normalizeSearch('مسوول'));
  });
  it('removes diacritics and tatweel, and converts Arabic-Indic digits', () => {
    expect(normalizeSearch('مَرْحَبًا')).toBe('مرحبا');
    expect(normalizeSearch('مـــرحبا')).toBe('مرحبا');
    expect(normalizeSearch('رقم ١٢٣ و ۴۵')).toBe('رقم 123 و 45');
  });
  it('lower-cases Latin text and collapses whitespace', () => { expect(normalizeSearch('  Wi-Fi   SPEED ')).toBe('wi-fi speed'); });
});

describe('reply search ranking', () => {
  it('returns everything in browsing order for an empty query, pinned first then favorites', () => {
    const fav = buildIndex(all.map(r => r.code === '/g03' ? { ...r, favorite: true } : r));
    expect(rankEntries(fav, '', new Set()).map(e => e.reply.code)[0]).toBe('/g03');
    expect(rankEntries(fav, '', new Set([all[5].id])).map(e => e.reply.code)[0]).toBe(all[5].code);
    expect(codes('')).toHaveLength(192);
  });
  it('puts an exact shortcut code first, with or without the slash', () => {
    expect(codes('/fv01')[0]).toBe('/fv01');
    expect(codes('fv01')[0]).toBe('/fv01');
    expect(codes('/FV01')[0]).toBe('/fv01');
  });
  it('ranks title matches above body-only matches', () => {
    const r = rankEntries(index, 'closing', none);
    expect(r.length).toBeGreaterThan(1);
    const firstBodyOnly = r.findIndex(e => !e.title.includes('closing') && !e.category.includes('closing') && !e.keywords.includes('closing'));
    const lastTitle = r.map(e => e.title.includes('closing')).lastIndexOf(true);
    if (firstBodyOnly !== -1 && lastTitle !== -1) expect(lastTitle).toBeLessThan(firstBodyOnly);
  });
  it('matches words in any order and requires every word', () => {
    const a = codes('router dsl'); const b = codes('dsl router');
    expect(a.length).toBeGreaterThan(0);
    expect(new Set(a)).toEqual(new Set(b));
    expect(codes('dsl zzzzqqqq')).toEqual([]);
  });
  it('finds Arabic text regardless of letter variants and diacritics', () => {
    const plain = codes('اهلا');
    expect(plain.length).toBeGreaterThan(0);
    expect(new Set(codes('أهلاً'))).toEqual(new Set(plain));
    expect(new Set(codes('أَهْلًا'))).toEqual(new Set(plain));
  });
  it('matches keywords in Arabic and English', () => {
    expect(codes('installation').some(c => c.startsWith('/fv'))).toBe(true);
    expect(codes('تركيب').some(c => c.startsWith('/fv'))).toBe(true);
  });
  it('still matches everything the previous whole-phrase search matched', () => {
    const queries = ['/g0', 'welcome', 'Welcome - evening', 'dsl', 'wi-fi', 'بخصوص', 'أهلاً وسهلاً', 'تحت أمر', 'installation', 'billing', '/', 'عميل', 'رقم', 'greetings /g01', 'No Response'];
    for (const q of queries) {
      const next = new Set(codes(q));
      for (const c of legacy(q)) expect(next.has(c), `"${q}" lost ${c}`).toBe(true);
    }
  });
});
