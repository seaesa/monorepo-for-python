const WEEK = 7;
const PERCENT = 100;

const sum = (counts: number[]) => counts.reduce((total, count) => total + count, 0);

/** Daily counts, oldest first: the total of the last seven days and its change from the seven
 * before, in percent. `null` when the earlier week is empty: there is nothing to compare with. */
export function weeklyTrend(daily: number[]): { thisWeek: number; change: number | null } {
  const thisWeek = sum(daily.slice(-WEEK));
  const lastWeek = sum(daily.slice(-WEEK - WEEK, -WEEK));
  const change = lastWeek === 0 ? null : Math.round((thisWeek / lastWeek - 1) * PERCENT);
  return { thisWeek, change };
}

/** `part` of `whole` in percent; 0 of nothing is 0. */
export const percentOf = (part: number, whole: number): number =>
  whole === 0 ? 0 : Math.round((part / whole) * PERCENT);
