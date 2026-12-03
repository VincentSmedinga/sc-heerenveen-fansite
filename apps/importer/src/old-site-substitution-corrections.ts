/**
 * A substitution that the files of the old fansite do not settle, and who went off (#1915).
 * The files have the minute in and the minute out of every player, not who replaced whom. At
 * the end of a match everyone who played it out goes off at that minute, so a substitute who
 * comes on then could replace any of them; the step `opstellingen` names nobody then, and this
 * list says who it was. A line that does not fit the files is a line in the log and changes
 * nothing.
 *
 * Unlike the lists of dates and results, a line can't go once the run on production has made
 * it: the step works the substitutions out again in every run and replaces them when they
 * differ, so without the line the substitution goes again. A line can go once the editors have
 * saved the report of its match (`match_reports.saved_by`), because the step then leaves it.
 */
export type OldSiteSubstitutionCorrection = {
  /** The code of the match in the files, such as `nec.uit`. */
  matchCode: string
  /** The code of the player of ours who came on. */
  playerIn: string
  /** The code of the player of ours who went off. */
  playerOut: string
  /** The season as the files write it, such as `0001`. */
  season: string
  /** Who says it. */
  source: string
}

const owner = 'the project owner'

export const oldSiteSubstitutionCorrections: readonly OldSiteSubstitutionCorrection[] = [
  { matchCode: 'nec.uit', playerIn: 'thomas.holm', playerOut: 'dennis.denooijer', season: '0001', source: owner },
  { matchCode: 'rodajc.uit', playerIn: 'thomas.holm', playerOut: 'jeffrey.talan', season: '0102', source: owner },
]
