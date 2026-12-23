import { describe, expect, it } from 'vitest';

import { percentOf, weeklyTrend } from './stats';

describe('weeklyTrend', () => {
  it('compares the last seven days with the seven before', () => {
    expect(weeklyTrend([1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 2, 2, 2])).toEqual({
      thisWeek: 6,
      change: 50,
    });
  });

  it('has no change to report when the earlier week is empty', () => {
    expect(weeklyTrend([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 3])).toEqual({
      thisWeek: 3,
      change: null,
    });
  });
});

describe('percentOf', () => {
  it('rounds, and answers 0 when there is nothing to divide', () => {
    expect(percentOf(1, 3)).toBe(33);
    expect(percentOf(0, 0)).toBe(0);
  });
});
