import { describe, expect, it } from 'vitest';
import { addBlank, addPart, clearComposer, composeMessage, emptyComposer, isEmptyComposer, movePart, removePart, setPartText, snapshot, undoComposer } from './composer';

describe('message composer', () => {
  it('starts with one empty part and reuses it for the first reply', () => {
    const { state } = addPart(emptyComposer(), 'مرحبا', { code: '/g01', title: 'Welcome' });
    expect(state.blocks).toHaveLength(1);
    expect(composeMessage(state.blocks)).toBe('مرحبا');
  });
  it('never overwrites existing content when another reply is added', () => {
    let s = addPart(emptyComposer(), 'one').state;
    s = setPartText(s, s.blocks[0].id, 'one edited');
    const added = addPart(s, 'two');
    expect(added.state.blocks.map(b => b.text)).toEqual(['one edited', 'two']);
    expect(composeMessage(added.state.blocks)).toBe('one edited\n\ntwo');
  });
  it('reuses a lone part whose text was emptied, but never a part that still has text', () => {
    let s = addPart(emptyComposer(), 'x').state;
    s = setPartText(s, s.blocks[0].id, '');
    expect(addPart(s, 'y').state.blocks).toHaveLength(1);
    s = setPartText(s, s.blocks[0].id, 'kept');
    expect(addPart(s, 'y').state.blocks.map(b => b.text)).toEqual(['kept', 'y']);
  });
  it('removes a single part and leaves a usable empty one when it was the last', () => {
    let s = addPart(addPart(emptyComposer(), 'a').state, 'b').state;
    s = removePart(s, s.blocks[0].id);
    expect(s.blocks.map(b => b.text)).toEqual(['b']);
    s = removePart(s, s.blocks[0].id);
    expect(s.blocks).toHaveLength(1);
    expect(isEmptyComposer(s.blocks)).toBe(true);
  });
  it('reorders parts', () => {
    let s = addPart(addPart(emptyComposer(), 'a').state, 'b').state;
    s = movePart(s, s.blocks[1].id, -1);
    expect(s.blocks.map(b => b.text)).toEqual(['b', 'a']);
    expect(movePart(s, s.blocks[0].id, -1)).toBe(s);
  });
  it('undoes additions, removals, clears and edit sessions step by step', () => {
    let s = addPart(emptyComposer(), 'a').state;
    s = addPart(s, 'b').state;
    s = clearComposer(s);
    expect(isEmptyComposer(s.blocks)).toBe(true);
    s = undoComposer(s);
    expect(s.blocks.map(b => b.text)).toEqual(['a', 'b']);
    s = undoComposer(s);
    expect(s.blocks.map(b => b.text)).toEqual(['a']);
    s = snapshot(s); s = setPartText(s, s.blocks[0].id, 'a changed');
    s = undoComposer(s);
    expect(s.blocks.map(b => b.text)).toEqual(['a']);
  });
  it('ignores blank parts when composing and supports adding a blank part to type into', () => {
    let s = addPart(emptyComposer(), 'a').state;
    const blank = addBlank(s); s = blank.state;
    expect(s.blocks).toHaveLength(2);
    expect(composeMessage(s.blocks)).toBe('a');
    expect(undoComposer(s).blocks).toHaveLength(1);
  });
  it('clearing an already empty composer is a no-op', () => { const s = emptyComposer(); expect(clearComposer(s)).toBe(s); });
});
