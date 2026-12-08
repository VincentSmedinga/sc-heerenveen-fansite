import { nextSeason } from './player-page'

/**
 * Seasons as ranges in Dutch: "2001/02 t/m 2003/04, 2005/06". A run of two or more seasons in a
 * row is one range, so a gap is a short phrase and not a sentence per season.
 */
export const seasonRanges = (seasons: readonly string[]) => {
  const sorted = seasons.toSorted()
  const ranges: string[] = []

  for (let start = 0; start < sorted.length;) {
    let end = start

    while (end + 1 < sorted.length && nextSeason(sorted[end]!) === sorted[end + 1]) end += 1
    ranges.push(end === start ? sorted[start]! : `${sorted[start]} t/m ${sorted[end]}`)
    start = end + 1
  }

  return ranges.join(', ')
}
