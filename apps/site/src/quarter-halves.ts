/**
 * The two tables of the goals per quarter of an hour, three quarters each: `name` is the header
 * of the column with the quarters, `half` is what the caption says, and `from` is the index of
 * the first quarter of the half.
 */
export const quarterHalves = [
  { from: 0, half: 'de eerste helft, van minuut 1 tot en met 45', name: 'Eerste helft' },
  { from: 3, half: 'de tweede helft, van minuut 46 tot en met 90', name: 'Tweede helft' },
] as const
