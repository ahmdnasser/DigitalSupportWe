export type Category = string;
export interface Reply { id: string; code: string; title: string; category: Category; text: string; favorite: boolean; custom?: boolean; }
export type ReplyDraft = Pick<Reply,'code'|'title'|'category'|'text'>;
