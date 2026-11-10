import { describe, expect, it } from 'vitest';
import { detectVariables, fillVariables } from './helpers';

describe('smart template helpers', () => {
  it('detects distinct variables in appearance order', () => {
    expect(detectVariables('{number} / {issue} / {number}')).toEqual(['number', 'issue']);
  });

  it('trims supplied values and leaves missing values visible', () => {
    expect(fillVariables('Line {number}: {issue}', { number: ' 123 ' })).toBe('Line 123: {issue}');
  });
});
