// Built-in category list and Arabic display names. Kept in sync with the shared reply data
// by categories.test.ts, so a new shared category can no longer ship without an Arabic name.
export const DEFAULT_CATEGORIES: string[] = ['Greetings','Hold & Follow-up','Empathy','Diagnosis','DSL & Router','Wi-Fi & Speed','Complaints','Billing','No Response','Closing','Customer Care','FV Installation','DSL Support','FTTH Support','Billing & Plans'];

export const CATEGORY_NAMES_AR: Record<string, string> = {
  'Greetings': 'الترحيب',
  'Hold & Follow-up': 'الانتظار والمتابعة',
  'Empathy': 'الاعتذار والتفهم',
  'Diagnosis': 'تشخيص المشكلة',
  'DSL & Router': 'DSL والراوتر',
  'Wi-Fi & Speed': 'Wi-Fi والسرعة',
  'Complaints': 'الشكاوى والتصعيد',
  'Billing': 'الباقات والفواتير',
  'No Response': 'عدم رد العميل',
  'Closing': 'إنهاء المحادثة',
  'Customer Care': 'خدمة العملاء',
  'FV Installation': 'تركيب FV',
  'DSL Support': 'دعم DSL',
  'FTTH Support': 'دعم FTTH',
  'Billing & Plans': 'الفواتير وتغيير الباقات',
};

/** Arabic name for a category, or undefined for private categories that have none. */
export const categoryNameAr = (category: string): string | undefined => CATEGORY_NAMES_AR[category];

/** Text for the "currently showing" line. Never repeats the same name twice. */
export function categoryLine(selected: string): string {
  if (selected === 'All Responses') return 'All categories';
  const ar = categoryNameAr(selected);
  return ar && ar !== selected ? `${selected} · ${ar}` : selected;
}
