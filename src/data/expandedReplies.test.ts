import { describe, expect, it } from 'vitest';
import seed from './replies.json';
import { expandedReplies } from './expandedReplies';

describe('expanded support journey library', () => {
  it('keeps the original 111 shared replies and adds unique shortcuts across requested services', () => {
    expect(seed).toHaveLength(111);
    const all = [...seed, ...expandedReplies];
    expect(all).toHaveLength(192);
    expect(new Set(all.map(r => r.id)).size).toBe(all.length);
    expect(new Set(all.map(r => r.code.toLowerCase())).size).toBe(all.length);
    for (const category of ['FV Installation','DSL Support','FTTH Support','Billing & Plans','Customer Care','Hold & Follow-up','No Response','Closing']) {
      expect(all.some(r => r.category === category), `missing ${category}`).toBe(true);
    }
    expect(expandedReplies.some(r => (r.keywords || []).some(k => /installation/i.test(k)))).toBe(true);
    expect(expandedReplies.some(r => (r.keywords || []).some(k => /تركيب/.test(k)))).toBe(true);
  });
});
