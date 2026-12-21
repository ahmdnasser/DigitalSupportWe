import { memo, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Star, Pin, Copy, Plus, PenLine, MoreHorizontal, Pencil, Files, Trash2, RotateCcw, Check } from 'lucide-react';
import type { ViewReply } from '../types';

export interface CardActions {
  select: (id: string) => void; copy: (r: ViewReply) => void; add: (r: ViewReply) => void; editFirst: (r: ViewReply) => void;
  favorite: (id: string) => void; pin: (id: string) => void; customize: (r: ViewReply) => void; duplicate: (r: ViewReply) => void;
  remove: (r: ViewReply) => void; restoreShared: (r: ViewReply) => void;
}
interface Props { reply: ViewReply; text: string; pinned: boolean; active: boolean; copied: boolean; actions: CardActions }

/** Arrow keys move between the buttons of a toolbar; Tab enters and leaves it with a single stop. */
function useRoving() {
  const ref = useRef<HTMLDivElement>(null);
  const buttons = () => [...(ref.current?.querySelectorAll<HTMLButtonElement>('button[data-roving]') || [])];
  const setStop = (target: HTMLElement) => buttons().forEach(b => { b.tabIndex = b === target ? 0 : -1; });
  useEffect(() => { const b = buttons(); b.forEach((x, i) => { x.tabIndex = i === 0 ? 0 : -1; }); });
  const onKeyDown = (e: KeyboardEvent) => {
    if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key) || e.altKey) return;
    const list = buttons(); const at = list.indexOf(document.activeElement as HTMLButtonElement); if (at < 0) return;
    e.preventDefault();
    const next = e.key === 'Home' ? 0 : e.key === 'End' ? list.length - 1 : (at + (e.key === 'ArrowRight' ? 1 : -1) + list.length) % list.length;
    setStop(list[next]); list[next].focus();
  };
  return { ref, onKeyDown, onFocus: (e: React.FocusEvent) => { if ((e.target as HTMLElement).matches('button[data-roving]')) setStop(e.target as HTMLElement); } };
}

function MoreMenu({ reply, actions }: { reply: ViewReply; actions: CardActions }) {
  const [open, setOpen] = useState(false); const wrap = useRef<HTMLDivElement>(null); const trigger = useRef<HTMLButtonElement>(null);
  const close = (refocus = true) => { setOpen(false); if (refocus) trigger.current?.focus(); };
  useEffect(() => {
    if (!open) return;
    wrap.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
    const away = (e: MouseEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', away); return () => document.removeEventListener('mousedown', away);
  }, [open]);
  const onKeyDown = (e: KeyboardEvent) => {
    if (!open) return;
    const items = [...(wrap.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') || [])]; const at = items.indexOf(document.activeElement as HTMLElement);
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); items[(at + 1) % items.length]?.focus(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); items[(at - 1 + items.length) % items.length]?.focus(); }
    else if (e.key === 'Tab') setOpen(false);
  };
  // Focus returns to the trigger first, so a dialog opened by the action hands focus back to it afterwards.
  const run = (fn: () => void) => () => { setOpen(false); trigger.current?.focus(); fn(); };
  return <div className="more-wrap" ref={wrap} onKeyDown={onKeyDown}>
    <button ref={trigger} data-roving className="icon-button more-btn" aria-haspopup="menu" aria-expanded={open} aria-label={`More actions for ${reply.code}`} title="More actions" onClick={() => setOpen(o => !o)}><MoreHorizontal size={18}/></button>
    {open && <div className="menu" role="menu" aria-label={`Actions for ${reply.code}`}>
      {reply.isPublic ? <>
        <button role="menuitem" className="menu-item" onClick={run(() => actions.customize(reply))}><Pencil size={15}/> Customize my version…<small>Saves a private copy of this reply</small></button>
        {reply.hasOverride && <button role="menuitem" className="menu-item" onClick={run(() => actions.restoreShared(reply))}><RotateCcw size={15}/> Restore shared version</button>}
      </> : <>
        <button role="menuitem" className="menu-item" onClick={run(() => actions.customize(reply))}><Pencil size={15}/> Edit stored reply…<small>Changes this reply permanently</small></button>
        <button role="menuitem" className="menu-item" onClick={run(() => actions.duplicate(reply))}><Files size={15}/> Duplicate</button>
        <div className="menu-sep" role="separator"/>
        <button role="menuitem" className="menu-item danger" onClick={run(() => actions.remove(reply))}><Trash2 size={15}/> Move to Recently deleted</button>
      </>}
    </div>}
  </div>;
}

export const ReplyCard = memo(function ReplyCard({ reply, text, pinned, active, copied, actions }: Props) {
  const head = useRoving(); const foot = useRoving();
  return <article className={`reply-card${active ? ' is-active' : ''}`} data-reply-id={reply.id} aria-label={`${reply.code} ${reply.title}`} onClick={() => actions.select(reply.id)} onFocus={() => actions.select(reply.id)}>
    <div className="reply-meta">
      <span className="code">{reply.code}</span><span className="category-tag">{reply.category}</span>
      <span className={`ownership-tag ${reply.isPublic ? 'shared' : 'personal'}`}>{reply.isPublic ? (reply.hasOverride ? 'Shared · customized' : 'Shared') : 'Yours'}</span>
      <div className="meta-actions" role="toolbar" aria-label="Favorite and pin" ref={head.ref} onKeyDown={head.onKeyDown} onFocus={head.onFocus}>
        <button data-roving className={`icon-button star-button${reply.favorite ? ' is-favorite' : ''}`} onClick={() => actions.favorite(reply.id)} aria-label={reply.favorite ? `Remove ${reply.code} from favorites` : `Add ${reply.code} to favorites`} aria-pressed={reply.favorite} title={reply.favorite ? 'Remove favorite' : 'Add to favorites'}><Star size={17} fill={reply.favorite ? 'currentColor' : 'none'}/></button>
        <button data-roving className={`icon-button pin-button${pinned ? ' is-pinned' : ''}`} onClick={() => actions.pin(reply.id)} aria-label={pinned ? `Unpin ${reply.code}` : `Pin ${reply.code}`} aria-pressed={pinned} title={pinned ? 'Unpin (stop keeping it at the top)' : 'Pin to the top of the list'}><Pin size={16} fill={pinned ? 'currentColor' : 'none'}/></button>
      </div>
    </div>
    <h3>{reply.title}</h3>
    <p dir="rtl" lang="ar" className="reply-text">{text}</p>
    <div className="reply-footer" role="toolbar" aria-label={`Actions for ${reply.code}`} ref={foot.ref} onKeyDown={foot.onKeyDown} onFocus={foot.onFocus}>
      <button data-roving className={`btn copy-btn${copied ? ' is-copied' : ''}`} onClick={() => actions.copy(reply)} title="Copy this reply (with customer details filled in)">{copied ? <Check size={16}/> : <Copy size={16}/>}{copied ? 'Copied' : 'Copy'}</button>
      <button data-roving className="btn add-btn" onClick={() => actions.add(reply)} aria-label={`Add ${reply.code} to the message composer`} title="Add to the message composer — keep browsing and combine several replies"><Plus size={16}/>Add</button>
      <button data-roving className="btn edit-btn" onClick={() => actions.editFirst(reply)} aria-label={`Edit ${reply.code} before copying`} title="Edit before copying — opens a copy in the composer. The stored reply is not changed."><PenLine size={15}/>Edit first</button>
      <MoreMenu reply={reply} actions={actions}/>
    </div>
  </article>;
});
