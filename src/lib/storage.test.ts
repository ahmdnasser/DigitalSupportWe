import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Reply } from '../types';
import { loadReplies, parseImport, saveReplies } from './storage';

const reply: Reply = { id: '1', code: '/test01', title: 'Test', category: 'Custom', text: 'Hello', favorite: false };
const fallback: Reply[] = [{ ...reply, category: 'Greetings' }];

function useMemoryStorage() {
  const data = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => data.set(key, value),
  });
  return data;
}

afterEach(() => vi.unstubAllGlobals());

describe('reply storage and imports', () => {
  it('saves and reloads replies', () => {
    useMemoryStorage();
    saveReplies([reply]);
    expect(loadReplies(fallback)).toEqual([reply]);
  });

  it('falls back to defaults when saved JSON is corrupted', () => {
    const data = useMemoryStorage();
    data.set('quickreply.replies.v1', '{broken');
    expect(loadReplies(fallback)).toEqual(fallback);
  });

  it('accepts custom categories and rejects duplicate IDs or shortcuts', () => {
    expect(parseImport(JSON.stringify([reply]))).toEqual([reply]);
    expect(() => parseImport(JSON.stringify([reply, reply]))).toThrow(/Duplicate IDs/);
    expect(() => parseImport(JSON.stringify([reply, { ...reply, id: '2' }]))).toThrow(/Duplicate shortcut codes/);
  });

  it('rejects malformed response records', () => {
    expect(() => parseImport(JSON.stringify([{ ...reply, text: '' }]))).toThrow(/valid categories/);
  });
});
