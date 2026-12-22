import type { ViewReply } from '../types';
import type { WorkspaceData } from './storage';

export type Workflow = WorkspaceData['workflow'];
export const SERVICES = ['FV Installation','DSL Support','FTTH Support','Billing & Plans','Customer Care'];
export const STAGES = ['Opening','Verification','Clarifying','Troubleshooting','Hold','Follow-up','Escalation','Closing'];
export const MOODS = ['Neutral','Calm','Confused','Upset','Angry','Satisfied'];

export const CHECKLISTS: Record<string, string[]> = {
  'FV Installation': ['Confirm service address and contact number','Check availability through an approved channel','Confirm the recorded visit status','Clarify what part of installation is incomplete','Read back only a confirmed appointment or estimate'],
  'DSL Support': ['Ask DSL/ADSL light state','Test at the main socket with a short cable','Temporarily bypass splitter and extensions','Compare one device over Ethernet and Wi‑Fi','Record error text and when the drop occurs'],
  'FTTH Support': ['Ask ONT Power, PON, and LOS states','Check for visible cable damage without unplugging fiber','Separate ONT/line symptoms from router/Wi‑Fi symptoms','Test one device over Ethernet if available','Record outage start time and affected devices'],
  'Billing & Plans': ['Confirm the service and billing period','Collect only a payment reference, never card credentials','Compare the displayed charge with the bill item','Explain options before any package change or cancellation','Confirm consent before proceeding'],
  'Customer Care': ['Let the customer finish and restate the main concern','Acknowledge the impact without promising an outcome','Separate confirmed facts from pending checks','Offer the available next step or escalation route','Confirm whether the concern is resolved'],
};
export const ANSWER_BRANCHES: Record<string, string[]> = {
  'FV Installation': ['التغطية متاحة','العنوان غير ظاهر','الفني حضر','الفني لم يحضر'],
  'DSL Support': ['DSL ثابتة','DSL بتومض','DSL مطفية','السرعة بطيئة على Wi-Fi فقط'],
  'FTTH Support': ['PON ثابتة وLOS مطفية','LOS حمراء','Power مطفية','البطء على Wi-Fi فقط'],
  'Billing & Plans': ['الدفع ظاهر','الدفع غير ظاهر','مبلغ غير متوقع','طلب تغيير أو إلغاء'],
  'Customer Care': ['قبل خطوات التشخيص','رفض الخطوات','طلب مشرف','الشكوى لم تُحل'],
};
export const CUSTOMER_FIELDS = [['customer','Customer name'],['phone','Mobile phone'],['landline','Landline'],['ticket','Ticket / reference'],['appointment','Appointment'],['estimate','Confirmed estimate']] as const;

/** Stage suggested when the agent picks the customer's answer chip. */
export const stageForAnswer = (answer: string) => /رفض|لم يحضر|غير ظاهر|لم تُحل|غير متاح/i.test(answer) ? 'Follow-up' : 'Troubleshooting';

/** Values used to fill {placeholders} in reply text. */
export function templateValues(customer: Record<string, string>, issue: string): Record<string, string> {
  return { ...customer, name: customer.customer || '', number: customer.number || customer.landline || customer.phone || '', reference: customer.ticket || '', duration: customer.estimate || customer.appointment || '', issue: issue || '' };
}

/** Up to three replies relevant to the current service/issue (falls back to the service's category). */
export function suggestReplies(replies: ViewReply[], workflow: Workflow): ViewReply[] {
  const issue = workflow.issue.toLocaleLowerCase();
  const relevant = replies.filter(r => r.category === workflow.service || (!!issue && `${r.title} ${r.text} ${(r.keywords || []).join(' ')}`.toLocaleLowerCase().includes(issue))).slice(0, 3);
  return relevant.length ? relevant : replies.filter(r => r.category === workflow.service).slice(0, 3);
}

export function handoverSummary(w: Workflow, customer: Record<string, string>): string {
  return [`الخدمة: ${w.service}`, `المشكلة: ${w.issue || 'غير محددة'}`, `المرحلة: ${w.stage}`, `حالة العميل: ${w.mood}`, `الخطوات المكتملة: ${w.completedSteps.join('؛ ') || 'لم تسجل بعد'}`, `رقم المرجع: ${customer.ticket || 'غير مضاف'}`, `الموعد/التقدير المؤكد: ${customer.appointment || customer.estimate || 'غير مضاف'}`, `ملاحظات الجلسة: ${w.notes || 'لا توجد'}`].join('\n');
}
