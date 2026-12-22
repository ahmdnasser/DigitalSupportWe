import { describe, expect, it } from 'vitest';
import seed from '../data/replies.json';
import { expandedReplies } from '../data/expandedReplies';
import { CATEGORY_NAMES_AR, DEFAULT_CATEGORIES, categoryLine } from './categories';

describe('categories', () => {
  it('has an Arabic name for every built-in category', () => {
    for (const c of DEFAULT_CATEGORIES) expect(CATEGORY_NAMES_AR[c], `missing Arabic name for ${c}`).toBeTruthy();
  });
  it('lists every category used by the shared replies', () => {
    const used = new Set([...seed, ...expandedReplies].map(r => r.category));
    for (const c of used) expect(DEFAULT_CATEGORIES, `${c} missing from DEFAULT_CATEGORIES`).toContain(c);
  });
  it('shows a category once when it has no distinct Arabic name', () => {
    expect(categoryLine('My private group')).toBe('My private group');
    expect(categoryLine('Greetings')).toBe('Greetings · الترحيب');
    expect(categoryLine('FTTH Support')).toBe('FTTH Support · دعم FTTH');
    expect(categoryLine('All Responses')).toBe('All categories');
  });
});
