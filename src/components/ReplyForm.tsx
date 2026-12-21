import { useRef, useState } from 'react';
import type { Reply, ReplyDraft } from '../types';
import { Modal } from './Modal';

const VARIABLES = ['customer','phone','landline','number','ticket','reference','appointment','estimate','duration','issue'];

export function ReplyForm({ initial, onSave, onClose, replies, availableCategories, isPublic }: { initial: ReplyDraft; onSave: (d: ReplyDraft) => void; onClose: () => void; replies: Reply[]; availableCategories: string[]; isPublic: boolean }) {
  const start = { ...initial, keywordsText: (initial.keywords || []).join(', ') };
  const [draft, setDraft] = useState(start); const [error, setError] = useState(''); const textRef = useRef<HTMLTextAreaElement>(null);
  const dirty = draft.code !== start.code || draft.title !== start.title || draft.category !== start.category || draft.text !== start.text || draft.keywordsText !== start.keywordsText;
  const requestClose = () => { if (!dirty || window.confirm('Discard your unsaved changes?')) onClose(); };
  function insertVariable(name: string) {
    const el = textRef.current; const token = `{${name}}`;
    const from = el?.selectionStart ?? draft.text.length; const to = el?.selectionEnd ?? from;
    setDraft(d => ({ ...d, text: d.text.slice(0, from) + token + d.text.slice(to) }));
    requestAnimationFrame(() => { el?.focus(); el?.setSelectionRange(from + token.length, from + token.length); });
  }
  function submit() {
    const code = draft.code.trim();
    if (!/^\/[a-zA-Z0-9_-]{2,24}$/.test(code)) { setError('Code must start with / and use 2–24 letters, digits, _ or -.'); return; }
    if (replies.some(r => r.code.toLowerCase() === code.toLowerCase() && r.code !== initial.code)) { setError('This shortcut code already exists.'); return; }
    if (!draft.text.trim() || !draft.title.trim()) { setError('Title and reply cannot be empty.'); return; }
    onSave({ code, category: draft.category, title: draft.title.trim(), text: draft.text.trim(), keywords: draft.keywordsText.split(/[,،]/).map(k => k.trim()).filter(Boolean) });
  }
  return <Modal title={isPublic ? 'Customize shared response' : initial.code ? 'Edit your response' : 'Add your response'} subtitle={isPublic ? 'Your changes are private to this username. The shared reply stays unchanged.' : 'This reply belongs to your workspace.'} onClose={requestClose} width={600}>
    <form onSubmit={e => { e.preventDefault(); submit(); }} onKeyDown={e => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); submit(); } }}>
      <div className="form-grid"><label>Shortcut code<input dir="ltr" value={draft.code} onChange={e => setDraft({ ...draft, code: e.target.value })} placeholder="/new01" required disabled={isPublic} data-autofocus={isPublic ? undefined : ''}/></label><label>Category<select value={draft.category} onChange={e => setDraft({ ...draft, category: e.target.value })}>{availableCategories.map(c => <option key={c} value={c}>{c}</option>)}</select></label></div>
      <label>Title<input value={draft.title} onChange={e => setDraft({ ...draft, title: e.target.value })} placeholder="Example: New connection" required data-autofocus={isPublic ? '' : undefined}/></label>
      <label>Search keywords · كلمات للبحث<input value={draft.keywordsText} onChange={e => setDraft({ ...draft, keywordsText: e.target.value })} placeholder="تركيب، متابعة، installation"/></label>
      <label>Response text<textarea ref={textRef} dir="rtl" rows={6} value={draft.text} onChange={e => setDraft({ ...draft, text: e.target.value })} placeholder="اكتب الرد هنا... واستخدم {number} للمتغيرات" required/></label>
      <div className="variable-row" aria-label="Insert a placeholder at the cursor"><span className="hint">Insert placeholder:</span>{VARIABLES.map(v => <button type="button" key={v} className="chip" onClick={() => insertVariable(v)} title={`Insert {${v}}`}>{`{${v}}`}</button>)}</div>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="modal-actions"><span className="hint push-left">Ctrl/⌘ + Enter to save</span><button type="button" className="btn secondary" onClick={requestClose}>Cancel</button><button className="btn primary" type="submit">{isPublic ? 'Save my version' : 'Save response'}</button></div>
    </form>
  </Modal>;
}
