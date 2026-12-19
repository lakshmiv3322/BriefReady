import { describe, expect, it } from 'vitest';
import { parseDateValue, parseMoney } from '../../src/core/values.js';

describe('value parsers', () => {
  it('does not parse arbitrary years or page counts as money', () => {
    expect(parseMoney('The year is 2027').amount).toBeNull();
    expect(parseMoney('Build 5 pages').amount).toBeNull();
  });
  it('parses suffix and explicit budget money', () => {
    expect(parseMoney('Budget is 30k').amount).toBe(30000);
    expect(parseMoney('$500').amount).toBe(500);
  });
  it('supports month names, ordinals and unambiguous numeric dates', () => {
    expect(parseDateValue('March 15, 2027').iso).toBe('2027-03-15');
    expect(parseDateValue('15th March 2027').iso).toBe('2027-03-15');
    expect(parseDateValue('Nov 20, 2027').iso).toBe('2027-11-20');
    expect(parseDateValue('20/11/2027').iso).toBe('2027-11-20');
  });
});
