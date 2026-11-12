import type { Reply, Category } from '../types';

const LEGACY_REPLIES_KEY = 'quickreply.replies.v1';
const LEGACY_CATEGORIES_KEY = 'quickreply.categories.v1';
const DEFAULT_CATEGORIES: Category[] = ['Greetings','Hold & Follow-up','Empathy','Diagnosis','DSL & Router','Wi-Fi & Speed','Complaints','Billing','No Response','Closing','Customer Care','FV Installation','DSL Support','FTTH Support','Billing & Plans'];
const ACTIVE_USER_KEY = 'we-digital-support.active-user.v1';
const MIGRATED_KEY = 'we-digital-support.legacy-migrated.v1';
const WORKSPACE_PREFIX = 'we-digital-support.workspace.v1:';

export type ReplyOverride = Pick<Reply, 'code' | 'title' | 'category' | 'text'>;
export interface WorkspaceData {
  username: string;
  customReplies: Reply[];
  categories: Category[];
  favorites: string[];
  recent: string[];
  publicOverrides: Record<string, ReplyOverride>;
  handlingNotes: string;
  theme: 'light' | 'dark';
  pinned: string[];
  deletedReplies: Reply[];
  workflow: { service: string; issue: string; stage: string; mood: string; completedSteps: string[]; notes: string; holdMinutes: number; noResponseMinutes: number };
}
const emptyWorkflow = () => ({ service: 'FV Installation', issue: '', stage: 'Clarifying', mood: 'Neutral', completedSteps: [] as string[], notes: '', holdMinutes: 2, noResponseMinutes: 5 });

function validReply(value: unknown): value is Reply {
  if (!value || typeof value !== 'object') return false;
  const r = value as Record<string, unknown>;
  return (!('keywords' in r) || (Array.isArray(r.keywords) && r.keywords.length <= 50 && r.keywords.every(k => typeof k === 'string' && k.length <= 100)))
    && typeof r.id === 'string' && !!r.id.trim() && typeof r.code === 'string' && !!r.code.trim()
    && typeof r.title === 'string' && !!r.title.trim() && typeof r.text === 'string' && !!r.text.trim()
    && typeof r.favorite === 'boolean' && typeof r.category === 'string' && !!r.category.trim() && r.category.trim().length <= 60;
}
function validCategories(value: unknown): value is string[] {
  return Array.isArray(value) && value.every(x => typeof x === 'string' && !!x.trim() && x.trim().length <= 60);
}
function validWorkflow(value: unknown): value is WorkspaceData['workflow'] {
  if (!value || typeof value !== 'object') return false;
  const item = value as Record<string, unknown>;
  return typeof item.service === 'string' && item.service.length <= 60 && typeof item.issue === 'string' && item.issue.length <= 300 && typeof item.stage === 'string' && item.stage.length <= 60
    && typeof item.mood === 'string' && item.mood.length <= 60 && typeof item.notes === 'string' && item.notes.length <= 2000
    && typeof item.holdMinutes === 'number' && item.holdMinutes >= 1 && item.holdMinutes <= 120 && typeof item.noResponseMinutes === 'number' && item.noResponseMinutes >= 1 && item.noResponseMinutes <= 120
    && Array.isArray(item.completedSteps) && item.completedSteps.length <= 100 && item.completedSteps.every(step => typeof step === 'string' && step.length <= 200);
}

// Legacy helpers remain available for old backup files and migration tests.
export function loadReplies(fallback: Reply[]): Reply[] {
  try { const parsed: unknown = JSON.parse(localStorage.getItem(LEGACY_REPLIES_KEY) || 'null'); return Array.isArray(parsed) && parsed.every(validReply) ? parsed : fallback; }
  catch { return fallback; }
}
export function saveReplies(value: Reply[]) { try { localStorage.setItem(LEGACY_REPLIES_KEY, JSON.stringify(value)); } catch { /* storage may be disabled */ } }
export function loadCategories(fallback: Category[] = DEFAULT_CATEGORIES): Category[] {
  try { const parsed: unknown = JSON.parse(localStorage.getItem(LEGACY_CATEGORIES_KEY) || 'null'); return validCategories(parsed) ? [...new Set([...fallback, ...parsed])] : fallback; }
  catch { return fallback; }
}
export function saveCategories(value: Category[]) { try { localStorage.setItem(LEGACY_CATEGORIES_KEY, JSON.stringify(value)); } catch { /* storage may be disabled */ } }
export function parseImport(text: string): Reply[] {
  const parsed: unknown = JSON.parse(text);
  if (!Array.isArray(parsed) || !parsed.every(validReply)) throw new Error('Expected a JSON array of replies with valid categories.');
  if (parsed.length > 5000) throw new Error('Import is limited to 5,000 responses.');
  const ids = new Set(parsed.map(x => x.id));
  if (ids.size !== parsed.length) throw new Error('Duplicate IDs in imported file.');
  const codes = new Set(parsed.map(x => x.code.trim().toLocaleLowerCase()));
  if (codes.size !== parsed.length) throw new Error('Duplicate shortcut codes in imported file.');
  return parsed;
}

export function normalizeUsername(value: string) { return value.trim().replace(/\s+/g, ' ').toLocaleLowerCase(); }
export function validateUsername(value: string) {
  const name = value.trim().replace(/\s+/g, ' ');
  if (!name || name.length > 32 || !/^[\p{L}\p{N}][\p{L}\p{N} ._-]*$/u.test(name)) throw new Error('Use 1–32 letters or numbers. Spaces, dots, underscores, and hyphens are also allowed.');
  return name;
}
export function activeUsername() { try { return localStorage.getItem(ACTIVE_USER_KEY) || ''; } catch { return ''; } }
export function setActiveUsername(username: string) {
  try { if (username) localStorage.setItem(ACTIVE_USER_KEY, username); else localStorage.removeItem(ACTIVE_USER_KEY); } catch { /* storage may be disabled */ }
}
export function emptyWorkspace(username: string): WorkspaceData {
  return { username, customReplies: [], categories: [], favorites: [], recent: [], publicOverrides: {}, handlingNotes: '', theme: 'light', pinned: [], deletedReplies: [], workflow: emptyWorkflow() };
}
function workspaceKey(username: string) { return WORKSPACE_PREFIX + encodeURIComponent(normalizeUsername(username)); }

function validWorkspace(value: unknown, username: string, seed: Reply[]): value is WorkspaceData & { version: 1 } {
  if (!value || typeof value !== 'object') return false;
  const w = value as Record<string, unknown>;
  if (w.version !== 1 || normalizeUsername(String(w.username || '')) !== normalizeUsername(username)
    || !Array.isArray(w.customReplies) || !w.customReplies.every(validReply) || !validCategories(w.categories)
    || !Array.isArray(w.favorites) || !w.favorites.every(x => typeof x === 'string')
    || !Array.isArray(w.recent) || !w.recent.every(x => typeof x === 'string')
    || typeof w.handlingNotes !== 'string' || w.handlingNotes.length > 4000
    || (w.theme !== 'light' && w.theme !== 'dark') || !w.publicOverrides || typeof w.publicOverrides !== 'object' || Array.isArray(w.publicOverrides)
    || (w.pinned !== undefined && (!Array.isArray(w.pinned) || !w.pinned.every(x => typeof x === 'string')))
    || (w.deletedReplies !== undefined && (!Array.isArray(w.deletedReplies) || !w.deletedReplies.every(validReply)))
    || (w.workflow !== undefined && !validWorkflow(w.workflow))) return false;
  const ids = new Set<string>();
  const codes = new Set(seed.map(r => r.code.toLocaleLowerCase()));
  const seedIds = new Set(seed.map(r => r.id));
  for (const r of w.customReplies as Reply[]) {
    if (seedIds.has(r.id) || ids.has(r.id) || codes.has(r.code.toLocaleLowerCase())) return false;
    ids.add(r.id); codes.add(r.code.toLocaleLowerCase());
  }
  const seedById = new Map(seed.map(r => [r.id, r]));
  for (const [id, override] of Object.entries(w.publicOverrides as Record<string, unknown>)) {
    const base = seedById.get(id);
    if (!base || !override || typeof override !== 'object') return false;
    const item = override as Record<string, unknown>;
    if (!['code', 'title', 'category', 'text'].every(k => typeof item[k] === 'string' && !!(item[k] as string).trim())) return false;
    if (item.code !== base.code || (item.category as string).length > 60) return false;
  }
  return true;
}

function migrateLegacy(username: string, seed: Reply[]): WorkspaceData {
  const result = emptyWorkspace(username);
  const oldReplies = loadReplies([]);
  const seedById = new Map(seed.map(r => [r.id, r]));
  for (const old of oldReplies) {
    const base = seedById.get(old.id);
    if (!base || old.custom) { result.customReplies.push({ ...old, custom: true }); continue; }
    if (old.favorite) result.favorites.push(old.id);
    if (old.code !== base.code || old.title !== base.title || old.category !== base.category || old.text !== base.text) {
      // Preserve an old per-browser edit as a personal overlay; the bundled reply remains intact.
      result.publicOverrides[old.id] = { code: base.code, title: old.title, category: old.category, text: old.text };
    }
  }
  try {
    const cats: unknown = JSON.parse(localStorage.getItem(LEGACY_CATEGORIES_KEY) || '[]');
    if (validCategories(cats)) result.categories = cats.filter(x => !DEFAULT_CATEGORIES.includes(x));
    const recent: unknown = JSON.parse(localStorage.getItem('quickreply.recent.v1') || '[]');
    if (Array.isArray(recent)) result.recent = recent.filter((x): x is string => typeof x === 'string').slice(0, 5);
    result.theme = localStorage.getItem('quickreply.theme.v1') === 'dark' ? 'dark' : 'light';
    localStorage.setItem(MIGRATED_KEY, '1');
  } catch { /* malformed legacy state is ignored */ }
  return result;
}

export function loadWorkspace(username: string, seed: Reply[]): WorkspaceData {
  try {
    const raw = localStorage.getItem(workspaceKey(username));
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (validWorkspace(parsed, username, seed)) {
        const w = parsed as WorkspaceData;
        return { ...emptyWorkspace(username), ...w, workflow: { ...emptyWorkflow(), ...w.workflow, completedSteps: [...(w.workflow?.completedSteps || [])] }, pinned: [...(w.pinned || [])], deletedReplies: [...(w.deletedReplies || [])], username, customReplies: w.customReplies.map(r => ({ ...r, custom: true })), favorites: [...new Set(w.favorites)], recent: w.recent.slice(0, 5) };
      }
    }
    if (localStorage.getItem(MIGRATED_KEY) !== '1') return migrateLegacy(username, seed);
  } catch { /* corrupt workspace data safely falls back to an empty workspace */ }
  return emptyWorkspace(username);
}
export function saveWorkspace(workspace: WorkspaceData) {
  try { localStorage.setItem(workspaceKey(workspace.username), JSON.stringify({ ...workspace, version: 1 })); } catch { /* storage may be disabled or full */ }
}

export function parseWorkspaceImport(text: string, seed: Reply[], username: string): WorkspaceData {
  const parsed: unknown = JSON.parse(text);
  let workspace: WorkspaceData;
  if (Array.isArray(parsed)) {
    workspace = emptyWorkspace(username);
    const sharedById = new Map(seed.map(r => [r.id, r]));
    for (const reply of parseImport(text)) {
      const shared = sharedById.get(reply.id);
      if (!shared) {
        workspace.customReplies.push({ ...reply, custom: true });
        if (reply.category && !DEFAULT_CATEGORIES.includes(reply.category) && !workspace.categories.includes(reply.category)) {
          workspace.categories.push(reply.category);
        }
        continue;
      }
      if (reply.favorite) workspace.favorites.push(reply.id);
      if (reply.title !== shared.title || reply.category !== shared.category || reply.text !== shared.text) workspace.publicOverrides[reply.id] = { code: shared.code, title: reply.title, category: reply.category, text: reply.text };
    }
  } else {
    if (!validWorkspace(parsed, username, seed)) throw new Error('This backup is invalid or belongs to a different username.');
    const imported = parsed as WorkspaceData;
    workspace = { ...emptyWorkspace(username), ...imported, workflow: { ...emptyWorkflow(), ...imported.workflow, completedSteps: [...(imported.workflow?.completedSteps || [])] }, pinned: [...(imported.pinned || [])], deletedReplies: [...(imported.deletedReplies || [])], username };
  }
  const reserved = new Set(seed.map(r => r.code.toLocaleLowerCase()));
  const ids = new Set<string>(); const codes = new Set<string>();
  for (const reply of workspace.customReplies) {
    const code = reply.code.trim().toLocaleLowerCase();
    if (reserved.has(code)) throw new Error(`Shortcut ${reply.code} is reserved for a shared reply.`);
    if (ids.has(reply.id) || codes.has(code)) throw new Error('Duplicate IDs or shortcut codes in this backup.');
    ids.add(reply.id); codes.add(code);
  }
  return { ...workspace, username, customReplies: workspace.customReplies.map(r => ({ ...r, custom: true })) };
}
