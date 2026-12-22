import { useEffect, useLayoutEffect, useRef } from 'react';
import { Undo2, Trash2, Copy, Check, Plus, ChevronUp, ChevronDown, X } from 'lucide-react';
import { composeMessage, isEmptyComposer, snapshot, type ComposerState } from '../lib/composer';

function AutoTextarea({ value, onChange, onFocus, id, placeholder, label }: { value: string; onChange: (v: string) => void; onFocus: () => void; id: string; placeholder?: string; label: string }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => { const el = ref.current; if (!el) return; el.style.height = 'auto'; el.style.height = `${Math.min(el.scrollHeight + 2, 240)}px`; }, [value]);
  return <textarea ref={ref} data-block-id={id} dir="auto" rows={2} aria-label={label} placeholder={placeholder} value={value} onFocus={onFocus} onChange={e => onChange(e.target.value)}/>;
}

export interface ComposerProps {
  state: ComposerState; copied: boolean; focusRequest: { id: string; n: number } | null;
  onChange: (update: (s: ComposerState) => ComposerState) => void;
  onEdit: (id: string, text: string) => void; onRemove: (id: string) => void; onMove: (id: string, dir: -1 | 1) => void;
  onAddBlank: () => void; onUndo: () => void; onClear: () => void; onCopy: () => void;
}

export function Composer({ state, copied, focusRequest, onChange, onEdit, onRemove, onMove, onAddBlank, onUndo, onClear, onCopy }: ComposerProps) {
  const { blocks, history } = state; const empty = isEmptyComposer(blocks); const chars = composeMessage(blocks).length;
  const parts = blocks.filter(b => b.text.trim()).length;
  useEffect(() => {
    if (!focusRequest) return;
    const el = document.querySelector<HTMLTextAreaElement>(`textarea[data-block-id="${focusRequest.id}"]`);
    if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); el.scrollIntoView({ block: 'nearest' }); }
  }, [focusRequest]);
  return <section className="composer" aria-label="Message composer" onKeyDown={e => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && !empty) { e.preventDefault(); onCopy(); } }}>
    <div className="composer-head"><h2>Message composer</h2><span className="composer-meta">{parts ? `${parts} ${parts === 1 ? 'part' : 'parts'} · ${chars} chars` : 'empty'}</span>
      <div className="composer-tools"><button className="btn ghost tiny" onClick={onUndo} disabled={!history.length} title="Undo the last change to the composer"><Undo2 size={14}/>Undo</button><button className="btn ghost tiny" onClick={onClear} disabled={empty && blocks.length === 1} title="Clear the whole message (Undo brings it back)"><Trash2 size={14}/>Clear</button></div></div>
    <p className="hint composer-sub">Combine replies, edit the wording, then copy. Nothing sends automatically.</p>
    <ol className="parts">{blocks.map((b, i) => <li className="part" key={b.id}>
      <div className="part-head"><span className="part-tag" title={b.source ? b.source.title : undefined}>{b.source ? <><b>{b.source.code}</b> {b.source.title}</> : 'Your text'}</span>
        {blocks.length > 1 && <div className="part-tools"><button className="icon-button small" aria-label="Move this part up" title="Move up" disabled={i === 0} onClick={() => onMove(b.id, -1)}><ChevronUp size={15}/></button><button className="icon-button small" aria-label="Move this part down" title="Move down" disabled={i === blocks.length - 1} onClick={() => onMove(b.id, 1)}><ChevronDown size={15}/></button><button className="icon-button small danger" aria-label="Remove this part from the message" title="Remove this part" onClick={() => onRemove(b.id)}><X size={15}/></button></div>}
        {blocks.length === 1 && (b.source || b.text.trim()) && <div className="part-tools"><button className="icon-button small danger" aria-label="Remove this part from the message" title="Remove this part" onClick={() => onRemove(b.id)}><X size={15}/></button></div>}
      </div>
      <AutoTextarea id={b.id} value={b.text} label={b.source ? `Message part from ${b.source.code}` : 'Message text'} placeholder={blocks.length === 1 ? 'Add replies from the library with “Add”, or type your own message here…' : 'Type here…'} onFocus={() => onChange(snapshot)} onChange={v => onEdit(b.id, v)}/>
    </li>)}</ol>
    <div className="composer-actions"><button className="btn light" onClick={onAddBlank} title="Add an empty part to type your own text"><Plus size={15}/>Add text</button><button className={`btn primary copy-message${copied ? ' is-copied' : ''}`} disabled={empty} onClick={onCopy} title="Copy the whole message (Ctrl/⌘ + Enter). Nothing is sent.">{copied ? <Check size={16}/> : <Copy size={16}/>}{copied ? 'Copied' : 'Copy message'}</button></div>
  </section>;
}
