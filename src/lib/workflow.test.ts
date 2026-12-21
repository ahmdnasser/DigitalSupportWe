import { describe, expect, it } from 'vitest';
import type { ViewReply } from '../types';
import { handoverSummary, stageForAnswer, suggestReplies, templateValues, type Workflow } from './workflow';

const wf: Workflow = { service: 'DSL Support', issue: '', stage: 'Clarifying', mood: 'Neutral', completedSteps: [], notes: '', holdMinutes: 2, noResponseMinutes: 5 };
const r = (id: string, category: string, title = id, text = ''): ViewReply => ({ id, code: '/' + id, title, category, text, favorite: false, isPublic: true, hasOverride: false });

describe('workflow helpers', () => {
  it('keeps the handover summary format and defaults', () => {
    expect(handoverSummary(wf, {})).toBe('الخدمة: DSL Support\nالمشكلة: غير محددة\nالمرحلة: Clarifying\nحالة العميل: Neutral\nالخطوات المكتملة: لم تسجل بعد\nرقم المرجع: غير مضاف\nالموعد/التقدير المؤكد: غير مضاف\nملاحظات الجلسة: لا توجد');
    expect(handoverSummary({ ...wf, issue: 'LOS red', completedSteps: ['a', 'b'], notes: 'n' }, { ticket: 'T1', estimate: '2 days' })).toContain('الخطوات المكتملة: a؛ b');
  });
  it('maps customer fields onto template variables as before', () => {
    const v = templateValues({ customer: 'Sara', phone: '010', landline: '02', ticket: 'T9', appointment: 'Mon', estimate: '3d' }, 'slow');
    expect(v).toMatchObject({ name: 'Sara', number: '02', reference: 'T9', duration: '3d', issue: 'slow', phone: '010' });
    expect(templateValues({ phone: '010' }, '').number).toBe('010');
  });
  it('infers the follow-up stage from negative customer answers', () => {
    expect(stageForAnswer('الفني لم يحضر')).toBe('Follow-up');
    expect(stageForAnswer('DSL ثابتة')).toBe('Troubleshooting');
  });
  it('suggests up to three replies for the service, plus issue matches', () => {
    const list = [r('a', 'DSL Support'), r('b', 'DSL Support'), r('c', 'DSL Support'), r('d', 'DSL Support'), r('e', 'Greetings', 'slow line')];
    expect(suggestReplies(list, wf).map(x => x.id)).toEqual(['a', 'b', 'c']);
    expect(suggestReplies([r('e', 'Greetings', 'slow line'), r('a', 'DSL Support')], { ...wf, issue: 'SLOW' }).map(x => x.id)).toEqual(['e', 'a']);
    expect(suggestReplies([r('z', 'Greetings')], wf)).toEqual([]);
  });
});
