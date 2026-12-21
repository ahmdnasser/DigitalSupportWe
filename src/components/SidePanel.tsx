import { useId, type ReactNode } from 'react';
import { ChevronDown, ClipboardList, Clock3, Copy, ListChecks, MessageCirclePlus, Plus, UserRound, X, Bell, StickyNote, Compass } from 'lucide-react';
import type { ViewReply } from '../types';
import { ANSWER_BRANCHES, CHECKLISTS, CUSTOMER_FIELDS, MOODS, SERVICES, STAGES, stageForAnswer, type Workflow } from '../lib/workflow';

export interface PanelOpen { customer: boolean; service: boolean; checklist: boolean; suggestions: boolean; reminders: boolean; notes: boolean }
export const PANEL_DEFAULTS: PanelOpen = { customer: true, service: true, checklist: false, suggestions: false, reminders: false, notes: false };

function Section({ title, icon, badge, open, onToggle, children }: { title: string; icon: ReactNode; badge?: ReactNode; open: boolean; onToggle: () => void; children: ReactNode }) {
  const id = useId();
  return <section className={`acc${open ? ' open' : ''}`}>
    <h3><button className="acc-head" aria-expanded={open} aria-controls={id} onClick={onToggle}>{icon}<span>{title}</span>{badge !== undefined && badge !== '' && <em className="acc-badge">{badge}</em>}<ChevronDown size={16} className="chev"/></button></h3>
    {open && <div className="acc-body" id={id}>{children}</div>}
  </section>;
}

interface Props {
  customer: Record<string, string>; onCustomer: (key: string, value: string) => void; onClearDetails: () => void;
  previewCode: string; previewText: string;
  workflow: Workflow; onWorkflow: (patch: Partial<Workflow>) => void;
  suggestions: ViewReply[]; onCopyReply: (r: ViewReply) => void; onAddReply: (r: ViewReply) => void;
  timer: { kind: string; endsAt: number } | null; timerNow: number; onStartReminder: (kind: string) => void;
  onCopyHandover: () => void; open: PanelOpen; onOpen: (patch: Partial<PanelOpen>) => void;
}

const clock = (ms: number) => `${Math.floor(Math.max(0, ms) / 60000)}:${String(Math.floor((Math.max(0, ms) % 60000) / 1000)).padStart(2, '0')}`;

export function HandlingPanel(p: Props) {
  const { workflow: w, open } = p; const toggle = (k: keyof PanelOpen) => () => p.onOpen({ [k]: !open[k] });
  const checklist = CHECKLISTS[w.service] || CHECKLISTS['Customer Care']; const done = checklist.filter(s => w.completedSteps.includes(s)).length;
  const filled = Object.values(p.customer).filter(v => v.trim()).length;
  return <>
    <Section title="Customer details" icon={<UserRound size={16}/>} badge={filled ? `${filled} filled` : ''} open={open.customer} onToggle={toggle('customer')}>
      <p className="hint">Current chat only · not saved · use only confirmed information.</p>
      <div className="customer-fields">{CUSTOMER_FIELDS.map(([key, label]) => <label key={key}>{label}<input type="text" inputMode="text" autoComplete="off" dir="auto" maxLength={key === 'phone' || key === 'landline' ? 40 : 120} value={p.customer[key] || ''} onChange={e => p.onCustomer(key, e.target.value)}/></label>)}</div>
      <div className="live-preview" dir="auto"><strong>Live preview{p.previewCode ? ` · ${p.previewCode}` : ''}</strong><span dir="rtl">{p.previewText || 'اختر رد من القائمة؛ الحقول الاختيارية الفارغة هتتحذف تلقائيًا.'}</span></div>
      <button className="btn light compact" onClick={p.onClearDetails}><X size={14}/>Clear customer details</button>
    </Section>
    <div className="group-label"><ClipboardList size={14}/> HANDLING WORKSPACE</div>
    <Section title="Service & stage" icon={<Compass size={16}/>} badge={`${w.service} · ${w.stage}`} open={open.service} onToggle={toggle('service')}>
      <div className="workflow-state">
        <label>Service<select value={w.service} onChange={e => p.onWorkflow({ service: e.target.value, completedSteps: [] })}>{SERVICES.map(s => <option key={s}>{s}</option>)}</select></label>
        <label>Conversation stage<select value={w.stage} onChange={e => p.onWorkflow({ stage: e.target.value })}>{STAGES.map(s => <option key={s}>{s}</option>)}</select></label>
        <label>Customer mood<select value={w.mood} onChange={e => p.onWorkflow({ mood: e.target.value })}>{MOODS.map(s => <option key={s}>{s}</option>)}</select></label>
        <label>Issue<input value={w.issue} onChange={e => p.onWorkflow({ issue: e.target.value })} placeholder="مثال: LOS red / بطء"/></label>
      </div>
      <div className="branch-row"><strong>Branch on the customer's answer</strong><div className="chips">{(ANSWER_BRANCHES[w.service] || []).map(answer => <button key={answer} className={`branch-chip${w.issue === answer ? ' selected' : ''}`} aria-pressed={w.issue === answer} onClick={() => p.onWorkflow({ issue: answer, stage: stageForAnswer(answer) })}>{answer}</button>)}</div></div>
    </Section>
    <Section title="Next-step checklist" icon={<ListChecks size={16}/>} badge={`${done}/${checklist.length}`} open={open.checklist} onToggle={toggle('checklist')}>
      {checklist.map(step => <label className="check-row" key={step}><input type="checkbox" checked={w.completedSteps.includes(step)} onChange={e => p.onWorkflow({ completedSteps: e.target.checked ? [...w.completedSteps, step] : w.completedSteps.filter(x => x !== step) })}/><span>{step}</span></label>)}
    </Section>
    <Section title="Suggested replies" icon={<MessageCirclePlus size={16}/>} badge={p.suggestions.length || ''} open={open.suggestions} onToggle={toggle('suggestions')}>
      {p.suggestions.length ? p.suggestions.map(r => <div key={r.id} className="suggestion-row"><span><b>{r.code}</b> {r.title}</span><button className="btn light tiny" title="Copy personalized reply" onClick={() => p.onCopyReply(r)}><Copy size={13}/>Copy</button><button className="btn light tiny" title="Add to message composer" onClick={() => p.onAddReply(r)}><Plus size={13}/>Add</button></div>) : <p className="hint">No suggestions for this service yet.</p>}
    </Section>
    <Section title="Reminders" icon={<Bell size={16}/>} badge={p.timer ? `${p.timer.kind} ${clock(p.timer.endsAt - p.timerNow)}` : ''} open={open.reminders} onToggle={toggle('reminders')}>
      <p className="hint">Reminders only show an in-app alert. They never message the customer.</p>
      <div className="timer-controls"><label>Hold (min)<input type="number" min={1} max={120} value={w.holdMinutes} onChange={e => p.onWorkflow({ holdMinutes: Math.max(1, Math.min(120, Number(e.target.value) || 1)) })}/></label><button className="btn secondary" onClick={() => p.onStartReminder('Hold')}><Clock3 size={15}/>Start hold reminder</button></div>
      <div className="timer-controls"><label>No reply (min)<input type="number" min={1} max={120} value={w.noResponseMinutes} onChange={e => p.onWorkflow({ noResponseMinutes: Math.max(1, Math.min(120, Number(e.target.value) || 1)) })}/></label><button className="btn secondary" onClick={() => p.onStartReminder('No-response')}><Clock3 size={15}/>Start no-response</button></div>
      {p.timer && <p className="hint">A {p.timer.kind} reminder is running — see the banner at the top of this panel.</p>}
    </Section>
    <Section title="Notes & handover" icon={<StickyNote size={16}/>} open={open.notes} onToggle={toggle('notes')}>
      <label className="session-notes">Session notes · don't enter passwords or payment data<textarea rows={3} maxLength={2000} value={w.notes} onChange={e => p.onWorkflow({ notes: e.target.value })} placeholder="What was checked and what should happen next?"/></label>
      <button className="btn light handover-btn" onClick={p.onCopyHandover}><Copy size={15}/>Copy handover summary</button>
    </Section>
  </>;
}
