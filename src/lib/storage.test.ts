import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Reply } from '../types';
import { loadReplies, parseImport, saveReplies, loadWorkspace, saveWorkspace, validateUsername, parseWorkspaceImport, emptyWorkspace } from './storage';

const reply: Reply = { id: '1', code: '/test01', title: 'Test', category: 'Custom', text: 'Hello', favorite: false };
const fallback: Reply[] = [{ ...reply, category: 'Greetings' }];

function useMemoryStorage() {
  const data = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => data.set(key, value),
    removeItem: (key: string) => data.delete(key),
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

  it('normalizes valid usernames and rejects invalid ones', () => {
    expect(validateUsername('  Sara   Ahmed ')).toBe('Sara Ahmed');
    expect(() => validateUsername('')).toThrow(/Use 1–32/);
    expect(() => validateUsername('name/<script>')).toThrow(/Use 1–32/);
  });

  it('keeps usernames in separate local workspaces', () => {
    useMemoryStorage();
    const seed = [{ ...reply, id: 'shared', code: '/shared01', category: 'Greetings' }];
    const sara = { ...emptyWorkspace('Sara'), customReplies: [{ ...reply, custom: true }] };
    saveWorkspace(sara);
    expect(loadWorkspace('Sara', seed).customReplies).toHaveLength(1);
    expect(loadWorkspace('Mona', seed).customReplies).toHaveLength(0);
  });

  it('loads previous workspace backups with safe defaults for new handling fields', () => {
    const data = useMemoryStorage();
    const oldShape = { version: 1, username: 'Sara', customReplies: [{ ...reply, custom: true }], categories: [], favorites: ['1'], recent: [], publicOverrides: {}, handlingNotes: 'keep me', theme: 'dark' };
    data.set('we-digital-support.workspace.v1:sara', JSON.stringify(oldShape));
    const loaded = loadWorkspace('Sara', []);
    expect(loaded.customReplies[0].code).toBe('/test01');
    expect(loaded.handlingNotes).toBe('keep me');
    expect(loaded.workflow.service).toBe('FV Installation');
    expect(loaded.pinned).toEqual([]);
  });

  it('migrates old browser replies into personal data without changing shared seeds', () => {
    useMemoryStorage();
    const shared = { id: 'shared', code: '/shared01', title: 'Shared title', category: 'Greetings', text: 'Shared text', favorite: false };
    saveReplies([{ ...shared, title: 'My title', favorite: true }, { ...reply, custom: true }]);
    const workspace = loadWorkspace('Ahmed', [shared]);
    expect(workspace.publicOverrides.shared.title).toBe('My title');
    expect(workspace.favorites).toContain('shared');
    expect(workspace.customReplies.map(r => r.id)).toEqual(['1']);
  });

  it('imports old backups as personal changes and leaves shared replies protected', () => {
    const base = { id: 'shared', code: '/shared01', title: 'Shared title', category: 'Greetings', text: 'Shared text', favorite: false };
    const imported = parseWorkspaceImport(JSON.stringify([{ ...base, title: 'My title', favorite: true }, reply]), [base], 'Sara');
    expect(imported.publicOverrides.shared.title).toBe('My title');
    expect(imported.favorites).toContain('shared');
    expect(imported.customReplies[0].id).toBe('1');
    expect(imported.categories).toContain('Custom');
  });
});
