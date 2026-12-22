import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { Search, MessageSquareText, Star, Plus, Download, Upload, Trash2, X, Menu, LayoutGrid, ShieldCheck, Keyboard, FileText, Moon, Sun, UserRound, Pin, History, PanelRightOpen, RotateCcw, FolderPlus, TriangleAlert, Bell, Eraser } from 'lucide-react';
import seed from './data/replies.json';
import { expandedReplies } from './data/expandedReplies';
import type { Reply, ReplyDraft, ViewReply } from './types';
import { downloadText, fillVariables, makeId } from './lib/helpers';
import { activeUsername, loadWorkspace, normalizeUsername, parseWorkspaceImport, saveWorkspace, setActiveUsername, type WorkspaceData } from './lib/storage';
import { DEFAULT_CATEGORIES, categoryLine } from './lib/categories';
import { buildIndex, rankEntries } from './lib/search';
import { addBlank, addPart, clearComposer, composeMessage, emptyComposer, movePart, removePart, setPartText, undoComposer, type ComposerState } from './lib/composer';
import { handoverSummary, suggestReplies, templateValues, type Workflow } from './lib/workflow';
import { useMediaQuery, usePersistentState } from './lib/hooks';
import { Login } from './components/Login';
import { Modal } from './components/Modal';
import { ReplyForm } from './components/ReplyForm';
import { ReplyCard, type CardActions } from './components/ReplyCard';
import { Composer } from './components/Composer';
import { HandlingPanel, PANEL_DEFAULTS } from './components/SidePanel';

const defaults: Reply[] = [...(seed as Reply[]), ...expandedReplies];
const ALL = 'All Responses';
const PAGE = 24;
type Update = (change: Partial<WorkspaceData> | ((cur: WorkspaceData) => WorkspaceData)) => void;
type Toast = { text: string; kind: 'ok' | 'error'; id: number };
const asset = (name: string) => `/assets/illustrations/${name}.webp`;
// Same hero-art rotation as before: alternate between the two agents, never repeating the previous visit's pick.
const HERO_ART = [asset('agent-male'), asset('agent-female')];
function chooseHeroArt() {
  try {
    const key = 'quickreply.heroArt.v1'; const saved = sessionStorage.getItem(key);
    if (saved && HERO_ART.includes(saved)) return saved;
    const previous = localStorage.getItem('quickreply.lastHeroArt.v1');
    const options = HERO_ART.filter(src => src !== previous);
    const selected = options[Math.floor(Math.random() * options.length)] || HERO_ART[0];
    sessionStorage.setItem(key, selected); localStorage.setItem('quickreply.lastHeroArt.v1', selected); return selected;
  } catch { return HERO_ART[0]; }
}

export default function App() {
  const [username, setUsername] = useState(() => activeUsername());
  const [workspace, setWorkspace] = useState<WorkspaceData | null>(() => { const name = activeUsername(); return name ? loadWorkspace(name, defaults) : null; });
  useEffect(() => { if (workspace && username) saveWorkspace(workspace); }, [workspace, username]);
  useEffect(() => { document.documentElement.dataset.theme = workspace?.theme || 'light'; }, [workspace?.theme]);
  const update = useCallback<Update>(change => setWorkspace(cur => cur ? (typeof change === 'function' ? change(cur) : { ...cur, ...change }) : cur), []);
  const enter = (name: string) => { setActiveUsername(name); setUsername(name); setWorkspace(loadWorkspace(name, defaults)); };
  const leave = () => { setActiveUsername(''); setUsername(''); setWorkspace(null); };
  if (!username || !workspace) return <Login onEnter={enter}/>;
  // Keyed by username so every piece of per-chat UI state resets when someone else opens their workspace.
  return <Dashboard key={normalizeUsername(username)} username={username} workspace={workspace} update={update} onSwitch={leave}/>;
}

function Dashboard({ username, workspace, update, onSwitch }: { username: string; workspace: WorkspaceData; update: Update; onSwitch: () => void }) {
  const [search, setSearch] = useState(''); const [selected, setSelected] = useState(ALL);
  const [onlyFavorites, setOnlyFavorites] = useState(false); const [onlyPinned, setOnlyPinned] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE); const [activeId, setActiveId] = useState('');
  const [editing, setEditing] = useState<ViewReply | null | undefined>(undefined);
  const [showTrash, setShowTrash] = useState(false); const [showHelp, setShowHelp] = useState(false); const [showProfile, setShowProfile] = useState(false); const [showReset, setShowReset] = useState(false);
  const [showCategory, setShowCategory] = useState(false); const [categoryDraft, setCategoryDraft] = useState(''); const [categoryError, setCategoryError] = useState('');
  const [menuOpen, setMenuOpen] = useState(false); const [panelOpen, setPanelOpen] = useState(false);
  const [customer, setCustomer] = useState<Record<string, string>>({});
  const [composer, setComposer] = useState<ComposerState>(emptyComposer); const [focusReq, setFocusReq] = useState<{ id: string; n: number } | null>(null);
  const [timer, setTimer] = useState<{ kind: string; endsAt: number } | null>(null); const [timerNow, setTimerNow] = useState(Date.now()); const [timerAlert, setTimerAlert] = useState('');
  const [toast, setToast] = useState<Toast | null>(null); const [copiedKey, setCopiedKey] = useState('');
  const [panelSections, setPanelSections] = usePersistentState('we-digital-support.ui.v1', PANEL_DEFAULTS);
  const compact = useMediaQuery('(max-width: 1150px)'); const [heroArt] = useState(chooseHeroArt);
  const searchRef = useRef<HTMLInputElement>(null); const navTouched = useRef(false);
  const toastTimer = useRef<number>(0); const copiedTimer = useRef<number>(0);
  const { workflow } = workspace;
  const modalOpen = editing !== undefined || showTrash || showHelp || showProfile || showCategory || showReset;

  // ---- feedback: one toast at a time, timers always cleared so rapid copying never cuts a message short
  const notify = useCallback((text: string, kind: Toast['kind'] = 'ok') => {
    window.clearTimeout(toastTimer.current); setToast({ text, kind, id: Date.now() });
    toastTimer.current = window.setTimeout(() => setToast(null), kind === 'error' ? 5000 : 2400);
  }, []);
  const markCopied = (key: string) => { window.clearTimeout(copiedTimer.current); setCopiedKey(key); copiedTimer.current = window.setTimeout(() => setCopiedKey(''), 1600); };
  useEffect(() => () => { window.clearTimeout(toastTimer.current); window.clearTimeout(copiedTimer.current); }, []);

  // ---- data
  const allReplies = useMemo<ViewReply[]>(() => {
    const shared = defaults.map(base => { const o = workspace.publicOverrides[base.id]; return { ...base, ...(o || {}), code: base.code, favorite: workspace.favorites.includes(base.id), custom: false, isPublic: true, hasOverride: !!o }; });
    return [...shared, ...workspace.customReplies.map(r => ({ ...r, favorite: workspace.favorites.includes(r.id), custom: true, isPublic: false, hasOverride: false }))];
  }, [workspace.customReplies, workspace.favorites, workspace.publicOverrides]);
  const pinnedSet = useMemo(() => new Set(workspace.pinned), [workspace.pinned]);
  const index = useMemo(() => buildIndex(allReplies), [allReplies]);
  const customCategories = workspace.categories.filter(c => !DEFAULT_CATEGORIES.includes(c));
  const allCategories = [...DEFAULT_CATEGORIES, ...customCategories];
  const filtered = useMemo(() => {
    const pool = index.filter(e => (selected === ALL || e.reply.category === selected) && (!onlyFavorites || e.reply.favorite) && (!onlyPinned || pinnedSet.has(e.reply.id)));
    return rankEntries(pool, search, pinnedSet).map(e => e.reply);
  }, [index, search, selected, onlyFavorites, onlyPinned, pinnedSet]);
  const filteredRef = useRef(filtered); filteredRef.current = filtered;
  const displayed = filtered.slice(0, visibleCount);
  const activeReply = filtered.find(r => r.id === activeId);
  const favoriteCount = allReplies.filter(r => r.favorite).length;
  const pinnedCount = allReplies.filter(r => pinnedSet.has(r.id)).length;   // counts only replies that still exist
  const recentReplies = workspace.recent.map(id => allReplies.find(r => r.id === id)).filter((r): r is ViewReply => !!r);
  const values = templateValues(customer, workflow.issue);
  const personalized = (r: Reply) => fillVariables(r.text, values);
  const suggestions = useMemo(() => suggestReplies(allReplies, workflow), [allReplies, workflow]);
  const parts = composer.blocks.filter(b => b.text.trim()).length;

  useEffect(() => { setVisibleCount(PAGE); setActiveId(search.trim() ? filteredRef.current[0]?.id ?? '' : ''); }, [search, selected, onlyFavorites, onlyPinned]);

  // ---- copying
  async function copyText(value: string, key: string, message: string, replyId?: string) {
    let ok = false;
    try { await navigator.clipboard.writeText(value); ok = true; }
    catch { try { const area = document.createElement('textarea'); area.value = value; area.style.position = 'fixed'; area.style.opacity = '0'; document.body.appendChild(area); area.select(); ok = document.execCommand('copy'); area.remove(); } catch { ok = false; } }
    if (!ok) { notify('Copy was blocked by the browser. Select the text and press Ctrl/⌘ + C.', 'error'); return false; }
    notify(message); markCopied(key);
    if (replyId) update(cur => cur.username === username ? { ...cur, recent: [replyId, ...cur.recent.filter(x => x !== replyId)].slice(0, 5) } : cur);
    return true;
  }
  const copyReply = (r: ViewReply) => { setActiveId(r.id); return copyText(personalized(r), r.id, `${r.code} copied ✓`, r.id); };
  const copyComposer = () => { const text = composeMessage(composer.blocks); if (!text) { notify('The composer is empty — add a reply first.', 'error'); return; } return copyText(text, 'composer', 'Message copied ✓'); };
  const copyHandover = () => copyText(handoverSummary(workflow, customer), 'handover', 'Handover summary copied ✓');

  // ---- composer (adding never replaces existing text; every change can be undone)
  function addToComposer(r: ViewReply, edit = false) {
    const id = makeId();
    setComposer(old => addPart(old, personalized(r), { code: r.code, title: r.title }, id).state); setActiveId(r.id);
    if (edit) { setFocusReq({ id, n: Date.now() }); if (compact) setPanelOpen(true); } else notify(`${r.code} added to the composer`);
  }
  const startNewChat = () => { setCustomer({}); setComposer(old => clearComposer(old)); setTimer(null); setTimerAlert(''); notify('New chat: details, composer and reminder cleared'); };

  // ---- stored-reply actions
  function toggleFavorite(id: string) { update(cur => ({ ...cur, favorites: cur.favorites.includes(id) ? cur.favorites.filter(x => x !== id) : [...cur.favorites, id] })); }
  function togglePin(id: string) { update(cur => ({ ...cur, pinned: cur.pinned.includes(id) ? cur.pinned.filter(x => x !== id) : [...cur.pinned, id] })); }
  function saveReply(draft: ReplyDraft) {
    const keywords = draft.keywords?.length ? draft.keywords : undefined;
    if (editing?.isPublic) update(cur => ({ ...cur, publicOverrides: { ...cur.publicOverrides, [editing.id]: { code: editing.code, title: draft.title, category: draft.category, text: draft.text } } }));
    else if (editing) update(cur => ({ ...cur, customReplies: cur.customReplies.map(r => r.id === editing.id ? { ...r, ...draft, keywords, custom: true } : r) }));
    else update(cur => ({ ...cur, customReplies: [{ id: makeId(), ...draft, keywords, favorite: false, custom: true }, ...cur.customReplies] }));
    if (!workspace.categories.includes(draft.category) && !DEFAULT_CATEGORIES.includes(draft.category)) update(cur => ({ ...cur, categories: [...cur.categories, draft.category] }));
    // A new reply's code sorts anywhere in the list, so show it straight away instead of leaving it off-screen.
    if (!editing) { setSelected(ALL); setOnlyFavorites(false); setOnlyPinned(false); setSearch(draft.code); }
    setEditing(undefined); notify(editing?.isPublic ? 'Your version was saved' : 'Reply saved ✓');
  }
  function restoreShared(r: ViewReply) { update(cur => { const next = { ...cur.publicOverrides }; delete next[r.id]; return { ...cur, publicOverrides: next }; }); notify(`${r.code} restored to the shared version`); }
  function duplicateReply(r: ViewReply) {
    const { isPublic: _p, hasOverride: _o, ...stored } = r; void _p; void _o;
    const copy: Reply = { ...stored, id: makeId(), code: `/dup${Date.now().toString(36)}`.slice(0, 24), title: `${r.title} · copy`, favorite: false, custom: true, keywords: [...(r.keywords || [])] };
    update(cur => ({ ...cur, customReplies: [copy, ...cur.customReplies] }));
    setSelected(ALL); setOnlyFavorites(false); setOnlyPinned(false); setSearch(copy.code);   // make the new copy visible behind the editor
    setEditing({ ...copy, isPublic: false, hasOverride: false }); notify('Copy created · review its shortcut and save');
  }
  function deleteReply(r: ViewReply) {
    if (!window.confirm(`Move ${r.code} to Recently deleted?`)) return;
    const { isPublic: _p, hasOverride: _o, ...stored } = r; void _p; void _o;
    update(cur => ({ ...cur, customReplies: cur.customReplies.filter(x => x.id !== r.id), favorites: cur.favorites.filter(x => x !== r.id), pinned: cur.pinned.filter(x => x !== r.id), deletedReplies: [{ ...stored, custom: true }, ...cur.deletedReplies] }));
    notify(`${r.code} moved to Recently deleted`);
  }
  function restoreDeleted(r: Reply) {
    if (allReplies.some(x => x.code.toLowerCase() === r.code.toLowerCase())) { notify(`${r.code} is already in use. Edit that shortcut before restoring.`, 'error'); return; }
    update(cur => ({ ...cur, deletedReplies: cur.deletedReplies.filter(x => x.id !== r.id), customReplies: [{ ...r, custom: true }, ...cur.customReplies] })); notify(`${r.code} restored`);
  }
  function addCategory() {
    const name = categoryDraft.trim().replace(/\s+/g, ' ');
    if (!name) { setCategoryError('Enter a category name.'); return; }
    if (name.length > 60) { setCategoryError('Use 60 characters or fewer.'); return; }
    if (allCategories.some(c => c.toLowerCase() === name.toLowerCase())) { setCategoryError('That category already exists.'); return; }
    update(cur => ({ ...cur, categories: [...cur.categories, name] })); setSelected(name); setShowCategory(false); setCategoryDraft(''); setCategoryError(''); setMenuOpen(false);
  }

  // ---- backup, import, reset
  const exportJSON = () => { downloadText(`we-digital-support-${normalizeUsername(username).replace(/[^\p{L}\p{N}_-]+/gu, '-')}-backup.json`, JSON.stringify({ ...workspace, version: 1 }, null, 2), 'application/json'); notify('Backup downloaded'); };
  const exportTXT = () => { downloadText('we-digital-support-replies.txt', allReplies.map(r => `${r.code} · ${r.category} · ${r.title}\n${r.text}`).join('\n\n---\n\n')); notify('Replies exported as TXT'); };
  function importJSON(file?: File) {
    if (!file) return;
    file.text().then(text => {
      const imported = parseWorkspaceImport(text, defaults, username);
      if (!window.confirm(`Replace ${username}'s private replies, categories, favorites, pins, and handling workspace from this backup? Shared replies cannot be replaced.`)) return;
      update({ customReplies: imported.customReplies, categories: imported.categories, favorites: imported.favorites, recent: imported.recent, publicOverrides: imported.publicOverrides, handlingNotes: imported.handlingNotes, pinned: imported.pinned, deletedReplies: imported.deletedReplies, workflow: imported.workflow });
      notify('Your workspace was imported');
    }).catch(err => notify(err instanceof Error ? err.message : 'Could not import file', 'error'));
  }
  function resetWorkspace() {
    const sharedIds = new Set(defaults.map(r => r.id));
    update(cur => ({ ...cur, customReplies: [], categories: [], favorites: [], publicOverrides: {}, recent: [], handlingNotes: '', pinned: cur.pinned.filter(id => sharedIds.has(id)) }));
    setSelected(ALL); setShowReset(false); notify('Your private workspace was reset');
  }

  // ---- reminders
  useEffect(() => {
    if (!timer) return;
    const id = window.setInterval(() => {
      const now = Date.now(); setTimerNow(now);
      if (now >= timer.endsAt) { setTimer(null); setTimerAlert(timer.kind); notify(`${timer.kind} reminder finished — check the conversation.`); }
    }, 1000);
    return () => window.clearInterval(id);
  }, [timer, notify]);
  const startReminder = (kind: string) => { const minutes = kind === 'Hold' ? workflow.holdMinutes : workflow.noResponseMinutes; setTimerAlert(''); setTimerNow(Date.now()); setTimer({ kind, endsAt: Date.now() + minutes * 60000 }); notify(`${kind} reminder set for ${minutes} min`); };

  // ---- search keyboard: ↑/↓ choose, Enter copy, Shift+Enter add, Esc clear
  function moveActive(dir: 1 | -1) {
    const list = filteredRef.current; if (!list.length) return;
    const at = list.findIndex(r => r.id === activeId);
    const next = Math.max(0, Math.min(list.length - 1, at < 0 ? (dir === 1 ? 0 : list.length - 1) : at + dir));
    setVisibleCount(c => Math.max(c, Math.ceil((next + 1) / PAGE) * PAGE)); setActiveId(list[next].id);
    requestAnimationFrame(() => document.querySelector(`[data-reply-id="${CSS.escape(list[next].id)}"]`)?.scrollIntoView({ block: 'nearest' }));
  }
  function onSearchKey(e: ReactKeyboardEvent<HTMLInputElement>) {
    if (e.nativeEvent.isComposing) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); navTouched.current = true; moveActive(e.key === 'ArrowDown' ? 1 : -1); }
    else if (e.key === 'Enter') { if (!activeReply || !(search.trim() || navTouched.current)) return; e.preventDefault(); if (e.shiftKey) addToComposer(activeReply); else copyReply(activeReply); }
    else if (e.key === 'Escape') { e.stopPropagation(); if (search) { e.preventDefault(); setSearch(''); } else e.currentTarget.blur(); }
  }

  // ---- stable card actions (cards are memoized, so typing in the composer doesn't re-render the list)
  const live = useRef<CardActions>(null as unknown as CardActions);
  live.current = { select: setActiveId, copy: copyReply as CardActions['copy'], add: r => addToComposer(r), editFirst: r => addToComposer(r, true), favorite: toggleFavorite, pin: togglePin, customize: r => setEditing(r), duplicate: duplicateReply, remove: deleteReply, restoreShared };
  const actions = useMemo<CardActions>(() => ({ select: id => live.current.select(id), copy: r => live.current.copy(r), add: r => live.current.add(r), editFirst: r => live.current.editFirst(r), favorite: id => live.current.favorite(id), pin: id => live.current.pin(id), customize: r => live.current.customize(r), duplicate: r => live.current.duplicate(r), remove: r => live.current.remove(r), restoreShared: r => live.current.restoreShared(r) }), []);

  // ---- global shortcuts (dialogs handle their own Escape/Tab)
  useEffect(() => {
    const handle = (e: KeyboardEvent) => {
      if (modalOpen) return;
      const t = e.target as HTMLElement; const typing = ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName) || t.isContentEditable;
      const focusSearch = () => { searchRef.current?.focus(); searchRef.current?.select(); };
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); focusSearch(); }
      else if (e.key === '/' && !typing && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); focusSearch(); }
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'n') { e.preventDefault(); setEditing(null); }
      else if (e.altKey && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
        const cards = [...document.querySelectorAll<HTMLElement>('.reply-card')]; if (!cards.length) return;
        const at = cards.indexOf((document.activeElement as HTMLElement | null)?.closest('.reply-card') as HTMLElement);
        e.preventDefault(); const next = cards[Math.max(0, Math.min(cards.length - 1, at + (e.key === 'ArrowDown' ? 1 : -1)))];
        next.querySelector<HTMLElement>('.copy-btn')?.focus(); next.scrollIntoView({ block: 'nearest' });
      } else if (e.key === 'Escape') { if (compact && panelOpen) setPanelOpen(false); else if (menuOpen) setMenuOpen(false); }
    };
    window.addEventListener('keydown', handle); return () => window.removeEventListener('keydown', handle);
  }, [modalOpen, compact, panelOpen, menuOpen]);

  const draft = editing ? { code: editing.code, title: editing.title, category: editing.category, text: editing.text, keywords: editing.keywords } : { code: '', title: '', category: selected === ALL ? 'Greetings' : selected, text: '' };
  const pick = (c: string) => { setSelected(c); setMenuOpen(false); };

  return <div className={`app-shell${compact ? ' is-compact' : ''}`}>
    {menuOpen && <button className="scrim" aria-label="Close menu" onClick={() => setMenuOpen(false)}/>}
    <aside className={`sidebar${menuOpen ? ' open' : ''}`} aria-label="Reply categories">
      <div className="brand"><div className="brand-icon"><MessageSquareText size={25}/></div><div><strong>We Digital Support</strong><span>Personal reply workspace</span></div></div>
      <div className="side-title"><span>REPLY CATEGORIES</span><img src={asset('folders')} alt="" height="44"/></div>
      <nav className="category-list">
        <button className={selected === ALL ? 'active' : ''} aria-current={selected === ALL} onClick={() => pick(ALL)}><LayoutGrid size={16}/><span>All replies</span><b>{allReplies.length}</b></button>
        {allCategories.map(c => <button key={c} className={selected === c ? 'active' : ''} aria-current={selected === c} onClick={() => pick(c)}><i/><span>{c}</span><b>{allReplies.filter(r => r.category === c).length}</b></button>)}
        <button className="add-category" onClick={() => { setShowCategory(true); setMenuOpen(false); }}><FolderPlus size={16}/><span>Add my category</span></button>
      </nav>
      <div className="side-tools"><span className="side-label">YOUR WORKSPACE</span>
        <button onClick={() => { setShowTrash(true); setMenuOpen(false); }}><History size={15}/><span>Recently deleted</span><b>{workspace.deletedReplies.length}</b></button>
        <button onClick={exportJSON}><Download size={15}/><span>Export my backup</span></button>
        <label className="side-file"><Upload size={15}/><span>Import my backup</span><input type="file" accept="application/json,.json" onChange={e => { importJSON(e.target.files?.[0]); e.target.value = ''; }}/></label>
      </div>
    </aside>

    <div className="main">
      <header className="topbar">
        <button className="icon-button menu-button" aria-label="Open categories" onClick={() => setMenuOpen(true)}><Menu size={21}/></button>
        <div className="breadcrumb"><span>We Digital Support</span><b>/ {selected === ALL ? 'All replies' : selected}</b></div>
        <div className="top-actions">
          <button className="btn ghost" onClick={() => setShowProfile(true)} title="Workspace and handling preferences"><UserRound size={16}/><span>{username}</span></button>
          <button className="btn ghost" onClick={() => update({ theme: workspace.theme === 'dark' ? 'light' : 'dark' })} title="Switch light / dark theme">{workspace.theme === 'dark' ? <Sun size={16}/> : <Moon size={16}/>}<span className="hide-md">{workspace.theme === 'dark' ? 'Light' : 'Dark'}</span></button>
          <button className="btn ghost" onClick={() => setShowHelp(true)} title="Keyboard shortcuts and help"><Keyboard size={16}/><span className="hide-md">Shortcuts</span></button>
          <button className="btn primary" onClick={() => setEditing(null)} title="Add my own reply (Ctrl/⌘ + N)"><Plus size={17}/><span>Add my reply</span></button>
        </div>
      </header>

      <div className="content">
        <section className="hero" aria-label="We Digital Support">
          <div className="hero-copy">
            <div className="hero-kicker">YOUR SUPPORT WORKSPACE · {username.toLocaleUpperCase()}</div>
            <h1>We Digital Support</h1>
            <p>Shared service replies stay safe. Your personal replies and preferences stay in your workspace.</p>
            <div className="hero-foot">
              <div className="stats">
                <div><LayoutGrid size={15}/><b>{defaults.length}</b><span>Shared replies</span></div>
                <div><Star size={15}/><b>{favoriteCount}</b><span>Favorites</span></div>
                <div><ShieldCheck size={15}/><b>{workspace.customReplies.length}</b><span>Your replies</span></div>
              </div>
              <div className="hero-productivity"><img src={asset('stopwatch')} alt="" height="44"/><span>Quick replies,<br/>smoother support</span><img src={asset('workflow')} alt="" height="44"/></div>
            </div>
          </div>
          <img className="hero-art" src={heroArt} alt="" fetchPriority="high"/>
        </section>

        <div className="workspace-grid">
          <main className="library" id="library">
            <div className="library-head">
              <div className="library-title"><img src={asset('response-cards')} alt="" height="46"/><div><h2>Reply Library</h2><p>{workspace.customReplies.length} personal replies and {defaults.length} shared replies</p></div></div>
              <div className="copy-guidance"><img src={asset('copy-tip')} alt="" height="40"/><span>Choose a reply, then copy it in one click.</span></div>
              <button className="btn light" onClick={exportTXT} title="Download every reply as a text file"><FileText size={15}/>Export TXT</button>
            </div>
            <div className="library-sticky">
              <div className="toolbar">
                <div className="search-wrap"><Search size={18}/>
                  <input ref={searchRef} type="search" role="searchbox" aria-label="Search replies" placeholder="Arabic text, keyword or /shortcut…" value={search} onChange={e => setSearch(e.target.value)} onKeyDown={onSearchKey} onFocus={() => { navTouched.current = false; }} enterKeyHint="go" autoComplete="off" spellCheck={false}/>
                  {search ? <button className="icon-button small" aria-label="Clear search" title="Clear search (Esc)" onClick={() => { setSearch(''); searchRef.current?.focus(); }}><X size={15}/></button> : <kbd>/</kbd>}
                </div>
                <button className={`toggle${onlyFavorites ? ' on' : ''}`} aria-pressed={onlyFavorites} onClick={() => setOnlyFavorites(v => !v)}><Star size={15} fill={onlyFavorites ? 'currentColor' : 'none'}/>Favorites<b>{favoriteCount}</b></button>
                <button className={`toggle${onlyPinned ? ' on' : ''}`} aria-pressed={onlyPinned} onClick={() => setOnlyPinned(v => !v)}><Pin size={15} fill={onlyPinned ? 'currentColor' : 'none'}/>Pinned<b>{pinnedCount}</b></button>
              </div>
              <p className="search-hint"><span><kbd>↑</kbd><kbd>↓</kbd> choose</span><span><kbd>Enter</kbd> copy</span><span><kbd>Shift</kbd>+<kbd>Enter</kbd> add to composer</span><span><kbd>Esc</kbd> clear</span></p>
            </div>
            {recentReplies.length > 0 && <div className="recent-strip"><span><History size={14}/>Recently copied</span>{recentReplies.map(r => <button key={r.id} className="chip" title={`Copy ${r.code} again: ${r.title}`} onClick={() => copyReply(r)}><b>{r.code}</b> {r.title}</button>)}</div>}
            <div className="filter-line" role="status" aria-live="polite"><span>Showing <b>{filtered.length}</b> {filtered.length === 1 ? 'reply' : 'replies'}</span><span className="filter-category">{categoryLine(selected)}</span>{search.trim() && selected !== ALL && <button className="link" onClick={() => setSelected(ALL)}>Search all categories</button>}</div>
            {displayed.length ? <div className="reply-grid">{displayed.map(r => <ReplyCard key={r.id} reply={r} text={personalized(r)} pinned={pinnedSet.has(r.id)} active={r.id === activeId} copied={copiedKey === r.id} actions={actions}/>)}</div>
              : <div className="empty-state">{onlyFavorites && !search ? <img src={asset('favorites')} alt="" height="48"/> : <Search size={34}/>}<h3>{onlyFavorites && !search ? 'No favorites here yet' : 'No matching replies'}</h3><p>{onlyFavorites && !search ? 'Tap the star on a reply to keep it one click away.' : 'Try another keyword or category, or add a private reply.'}</p>{(search || selected !== ALL || onlyFavorites || onlyPinned) && <button className="btn light" onClick={() => { setSearch(''); setSelected(ALL); setOnlyFavorites(false); setOnlyPinned(false); }}>Show all replies</button>}</div>}
            {filtered.length > displayed.length && <div className="load-more"><button className="btn light" onClick={() => setVisibleCount(c => c + PAGE)}>Show {Math.min(PAGE, filtered.length - displayed.length)} more · {filtered.length - displayed.length} left</button></div>}
            <footer className="site-footer"><img src={asset('support-team-footer')} alt="Support team working together" height="64" loading="lazy" decoding="async"/><div><strong>We Digital Support</strong><span>Independent productivity tool · Not affiliated with or endorsed by WE</span></div></footer>
          </main>

          {compact && panelOpen && <button className="scrim panel-scrim" aria-label="Close composer panel" onClick={() => setPanelOpen(false)}/>}
          <aside className={`side-panel${panelOpen ? ' open' : ''}`} aria-label="Message composer and handling workspace" inert={compact && !panelOpen}>
            <div className="panel-bar"><strong>Current chat</strong>
              <button className="btn ghost tiny" onClick={startNewChat} title="Clear customer details, the composer (Undo restores it) and any reminder"><Eraser size={14}/>New chat</button>
              {compact && <button className="icon-button small" aria-label="Close panel" onClick={() => setPanelOpen(false)}><X size={17}/></button>}
            </div>
            {timer && <div className="banner timer-live" role="status"><Bell size={15}/><span>{timer.kind} reminder · {Math.floor(Math.max(0, timer.endsAt - timerNow) / 60000)}:{String(Math.floor((Math.max(0, timer.endsAt - timerNow) % 60000) / 1000)).padStart(2, '0')}</span><button className="icon-button small" aria-label="Cancel reminder" onClick={() => { setTimer(null); notify('Reminder cancelled'); }}><X size={14}/></button></div>}
            {timerAlert && <div className="banner alert" role="alert"><TriangleAlert size={15}/><span>{timerAlert} reminder finished — check the conversation.</span><button className="icon-button small" aria-label="Dismiss reminder alert" onClick={() => setTimerAlert('')}><X size={14}/></button></div>}
            <Composer state={composer} copied={copiedKey === 'composer'} focusRequest={focusReq} onChange={fn => setComposer(fn)}
              onEdit={(id, text) => setComposer(old => setPartText(old, id, text))} onRemove={id => setComposer(old => removePart(old, id))} onMove={(id, dir) => setComposer(old => movePart(old, id, dir))}
              onAddBlank={() => { const id = makeId(); setComposer(old => addBlank(old, id).state); setFocusReq({ id, n: Date.now() }); }}
              onUndo={() => { setComposer(old => undoComposer(old)); notify('Last composer change undone'); }} onClear={() => { setComposer(old => clearComposer(old)); notify('Composer cleared · Undo brings it back'); }} onCopy={() => { void copyComposer(); }}/>
            <div className="panel-scroll">
              <HandlingPanel customer={customer} onCustomer={(k, v) => setCustomer(c => ({ ...c, [k]: v }))} onClearDetails={() => { setCustomer({}); notify('Customer details cleared'); }}
                previewCode={activeReply?.code || ''} previewText={activeReply ? personalized(activeReply) : ''}
                workflow={workflow} onWorkflow={(patch: Partial<Workflow>) => update(cur => ({ ...cur, workflow: { ...cur.workflow, ...patch } }))}
                suggestions={suggestions} onCopyReply={r => { void copyReply(r); }} onAddReply={r => addToComposer(r)}
                timer={timer} timerNow={timerNow} onStartReminder={startReminder} onCopyHandover={() => { void copyHandover(); }} open={panelSections} onOpen={setPanelSections}/>
            </div>
          </aside>
        </div>
      </div>
    </div>

    {compact && !panelOpen && <button className="panel-fab" onClick={() => setPanelOpen(true)} aria-label="Open composer and handling panel"><PanelRightOpen size={18}/>Composer{parts ? <b>{parts}</b> : null}</button>}
    {toast && <div className={`toast ${toast.kind}`} role={toast.kind === 'error' ? 'alert' : 'status'} key={toast.id}>{toast.text}</div>}

    {editing !== undefined && <ReplyForm initial={draft} replies={allReplies} availableCategories={allCategories} isPublic={!!editing?.isPublic} onClose={() => setEditing(undefined)} onSave={saveReply}/>}
    {showCategory && <Modal title="Add my category" subtitle="Private categories are saved only in your workspace." onClose={() => { setShowCategory(false); setCategoryError(''); }} width={440}>
      <form onSubmit={e => { e.preventDefault(); addCategory(); }}><label>Category name<input data-autofocus value={categoryDraft} maxLength={60} onChange={e => { setCategoryDraft(e.target.value); setCategoryError(''); }} placeholder="Example: Escalations"/></label>{categoryError && <p className="error" role="alert">{categoryError}</p>}<div className="modal-actions"><button type="button" className="btn secondary" onClick={() => { setShowCategory(false); setCategoryError(''); }}>Cancel</button><button className="btn primary" type="submit">Add category</button></div></form>
    </Modal>}
    {showTrash && <Modal title="Recently deleted" subtitle="Your deleted personal replies. Restore one to bring it back." onClose={() => setShowTrash(false)} width={640}>
      {workspace.deletedReplies.length ? <div className="trash-list">{workspace.deletedReplies.map(r => <div className="trash-row" key={r.id}><div><b>{r.code}</b> {r.title}<p dir="rtl" lang="ar">{r.text}</p></div><button className="btn light" onClick={() => restoreDeleted(r)}><RotateCcw size={14}/>Restore</button></div>)}</div> : <p className="hint">Nothing here. Deleted personal replies will appear in this list.</p>}
    </Modal>}
    {showProfile && <Modal title="Workspace" subtitle={`Signed in as “${username}” in this browser.`} onClose={() => setShowProfile(false)} width={540}>
      <label>My handling preferences<textarea data-autofocus rows={5} maxLength={4000} value={workspace.handlingNotes} onChange={e => update({ handlingNotes: e.target.value })} placeholder="Your own reminders, e.g. preferred wording or order of checks."/></label>
      <p className="hint">Saved only in this browser. A username is not a password; anyone using this browser can open it.</p>
      <div className="modal-actions"><button className="btn secondary" onClick={() => { setShowProfile(false); onSwitch(); }}>Switch username</button><button className="btn primary" onClick={() => setShowProfile(false)}>Done</button></div>
      <div className="danger-zone"><div><strong>Danger zone</strong><p className="hint">Erase your private replies, categories, favorites and preferences in this browser.</p></div><button className="btn danger" onClick={() => { setShowProfile(false); setShowReset(true); }}><Trash2 size={15}/>Reset my workspace…</button></div>
    </Modal>}
    {showReset && <Modal title="Reset your private workspace?" subtitle={`This only affects “${username}” in this browser.`} onClose={() => setShowReset(false)} width={520}>
      <p><b>Permanently deleted:</b> your personal replies, your personal versions of shared replies, your private categories, favorites, the recently-copied list, and your handling-preferences note. Pins on your personal replies go with them.</p>
      <p><b>Not changed:</b> the shared replies, pins on shared replies, Recently deleted, the handling workspace (service, checklist, notes, reminders) and your theme.</p>
      <p className="hint">This cannot be undone. Download a backup first if you might want anything back.</p>
      <div className="modal-actions"><button className="btn light push-left" onClick={exportJSON}><Download size={15}/>Back up first</button><button className="btn secondary" data-autofocus onClick={() => setShowReset(false)}>Cancel</button><button className="btn danger" onClick={resetWorkspace}>Reset workspace</button></div>
    </Modal>}
    {showHelp && <Modal title="Shortcuts & help" subtitle="Everything below works without leaving the keyboard." onClose={() => setShowHelp(false)} width={620}>
      <div className="shortcut-grid">
        <div><kbd>/</kbd> or <kbd>Ctrl</kbd>/<kbd>⌘</kbd>+<kbd>K</kbd><span>Focus search</span></div>
        <div><kbd>↑</kbd> <kbd>↓</kbd><span>Choose a result (while in search)</span></div>
        <div><kbd>Enter</kbd><span>Copy the highlighted reply</span></div>
        <div><kbd>Shift</kbd>+<kbd>Enter</kbd><span>Add it to the composer instead</span></div>
        <div><kbd>Esc</kbd><span>Clear the search, or close a dialog</span></div>
        <div><kbd>Alt</kbd>+<kbd>↑</kbd>/<kbd>↓</kbd><span>Jump between reply cards</span></div>
        <div><kbd>←</kbd> <kbd>→</kbd><span>Move between a card's buttons</span></div>
        <div><kbd>Ctrl</kbd>/<kbd>⌘</kbd>+<kbd>Enter</kbd><span>Copy the composer message (inside the composer)</span></div>
        <div><kbd>Ctrl</kbd>/<kbd>⌘</kbd>+<kbd>N</kbd><span>Add my own reply</span></div>
      </div>
      <h3 className="help-h">Card buttons</h3>
      <p><b>Copy</b> copies the reply with customer details filled in. <b>Add</b> puts it in the composer so you can combine several replies. <b>Edit first</b> adds it to the composer and puts the cursor there. The stored reply never changes. To change the stored reply itself, use <b>⋯ → Customize / Edit stored reply</b>.</p>
      <h3 className="help-h">How it works</h3>
      <p>Add reply cards to the composer to combine and edit a message before copying. Customer fields are temporary and clear when you start the next chat. Timers are reminders only; the app never sends messages. Shared replies cannot be deleted. Username profiles remain local to this browser and are not password-protected or synchronized. Use <b>Export my backup</b> in the sidebar to keep a copy.</p>
      <div className="modal-actions"><button className="btn light" onClick={exportJSON}><Download size={15}/>Backup my workspace</button><button className="btn primary" onClick={() => setShowHelp(false)}>Done</button></div>
    </Modal>}
  </div>;
}

