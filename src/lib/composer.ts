import { makeId } from './helpers';

export interface Block { id: string; text: string; source?: { code: string; title: string } }
export interface ComposerState { blocks: Block[]; history: Block[][] }

const HISTORY_LIMIT = 30;
export const newBlock = (text = '', source?: Block['source'], id: string = makeId()): Block => ({ id, text, ...(source ? { source } : {}) });
export const emptyComposer = (): ComposerState => ({ blocks: [newBlock()], history: [] });

const same = (a: Block[], b: Block[]) => a.length === b.length && a.every((x, i) => x.id === b[i].id && x.text === b[i].text);
/** Records the current blocks so Undo can return to them (skipped when nothing changed since the last snapshot). */
export function snapshot(state: ComposerState): ComposerState {
  const last = state.history[state.history.length - 1];
  if (last && same(last, state.blocks)) return state;
  return { ...state, history: [...state.history, state.blocks].slice(-HISTORY_LIMIT) };
}

export const isEmptyComposer = (blocks: Block[]) => !blocks.some(b => b.text.trim());
export const composeMessage = (blocks: Block[]) => blocks.map(b => b.text.trim()).filter(Boolean).join('\n\n');

/** Appends a reply as a new part. Existing content is never replaced; a lone empty part is reused. */
export function addPart(state: ComposerState, text: string, source?: Block['source'], id: string = makeId()): { state: ComposerState; id: string } {
  const base = snapshot(state);
  const only = base.blocks.length === 1 && !base.blocks[0].text.trim() && !base.blocks[0].source;
  const block = newBlock(text, source, id);
  return { state: { ...base, blocks: only ? [block] : [...base.blocks, block] }, id: block.id };
}
export function addBlank(state: ComposerState, id: string = makeId()): { state: ComposerState; id: string } {
  const base = snapshot(state); const block = newBlock('', undefined, id);
  return { state: { ...base, blocks: [...base.blocks, block] }, id: block.id };
}
export const setPartText = (state: ComposerState, id: string, text: string): ComposerState => ({ ...state, blocks: state.blocks.map(b => b.id === id ? { ...b, text } : b) });
export function removePart(state: ComposerState, id: string): ComposerState {
  const base = snapshot(state); const blocks = base.blocks.filter(b => b.id !== id);
  return { ...base, blocks: blocks.length ? blocks : [newBlock()] };
}
export function movePart(state: ComposerState, id: string, dir: -1 | 1): ComposerState {
  const i = state.blocks.findIndex(b => b.id === id); const j = i + dir;
  if (i < 0 || j < 0 || j >= state.blocks.length) return state;
  const base = snapshot(state); const blocks = [...base.blocks]; [blocks[i], blocks[j]] = [blocks[j], blocks[i]];
  return { ...base, blocks };
}
export function clearComposer(state: ComposerState): ComposerState {
  if (isEmptyComposer(state.blocks) && state.blocks.length === 1) return state;
  return { ...snapshot(state), blocks: [newBlock()] };
}
export function undoComposer(state: ComposerState): ComposerState {
  const last = state.history[state.history.length - 1];
  return last ? { blocks: last, history: state.history.slice(0, -1) } : state;
}
