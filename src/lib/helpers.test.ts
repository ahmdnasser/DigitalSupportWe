import { describe, expect, it } from 'vitest';
import { detectVariables, fillVariables } from './helpers';

describe('smart template helpers', () => {
  it('detects distinct variables in appearance order', () => {
    expect(detectVariables('{number} / {issue} / {number}')).toEqual(['number', 'issue']);
  });

  it('trims text values and omits missing optional fields without leaking placeholders', () => {
    expect(fillVariables('Line {number}: {issue}', { number: ' 123 ' })).toBe('Line 123: المشكلة');
    expect(fillVariables('تم تسجيل الطلب. رقم المرجع {ticket} للمتابعة، ونكمل الخطوة.', {})).toBe('تم تسجيل الطلب. ونكمل الخطوة.');
  });

  it('preserves leading zeroes in phone and landline strings', () => {
    expect(fillVariables('رقم الموبايل {phone} والخط الأرضي {landline}.', { phone: '01001234567', landline: '0234567890' })).toBe('رقم الموبايل 01001234567 والخط الأرضي 0234567890.');
  });

  it('removes unknown custom placeholders rather than leaving braces in copied text', () => {
    expect(fillVariables('أهلًا {customer}، رقم الطلب {customRef}.', {})).not.toMatch(/\{[^}]+\}/);
    expect(fillVariables('أهلًا {customer}، رقم حضرتك {landline}.', {})).toBe('أهلًا حضرتك.');
  });
});
