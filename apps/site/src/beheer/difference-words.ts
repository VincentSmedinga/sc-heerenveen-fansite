import type { Match, MatchChange } from '@fansite/db/schema'

import { oldSiteGoalsReason, partLabels, secondSourceOf, sourceLabels, takenOverAt } from '@fansite/db/match-conflicts'

import { formatVersionTime } from '../news'

// What an editor reads of a difference that waits for a part of a match: whose values the
// two are, what happens when nobody decides, and what the two buttons do. A difference between
// Wikipedia and an entry of the editors is taken over by the import after seven days, in the
// season that is on only (issue 1025); a difference between two sources (issue 974) waits
// until a person decides. The goals the import kept of the archive of the Fansite of 1997 to
// 2006, because they do not add up to the score (`oldSiteGoalsReason`), have words of their own
// (issue 2856): they are not from Wikipedia.

/** The words of one difference on the page of its match. */
export type DifferenceWords = {
  heading: string
  /** The button that keeps the match as it is. */
  keep: string
  /** What happens until, and without, a decision. */
  note: string
  /** The name of the value the match has. */
  ours: string
  /** The button that takes the other value over. */
  takeOver: string
  /** The name of the other value. */
  theirs: string
}

const capital = (text: string) => `${text.slice(0, 1).toLocaleUpperCase('nl')}${text.slice(1)}`

export function differenceWords(
  difference: Pick<MatchChange, 'firstSeenAt' | 'reason' | 'season'> & { part: NonNullable<MatchChange['part']> },
  match: Pick<Match, 'dataSource'>,
  now: Date,
  hasReport = false,
): DifferenceWords {
  if (difference.reason === oldSiteGoalsReason) {
    return {
      heading: 'Doelpunten uit het archief van de Fansite tellen niet op',
      keep: 'Neem de lijst niet over',
      note: 'De lijst telt niet op tot de uitslag, dus de import zet haar niet bij de wedstrijd. Neem je haar over, vul haar dan aan.',
      ours: 'Stond bij de wedstrijd',
      takeOver: 'Neem de lijst over',
      theirs: 'Archief van de Fansite',
    }
  }

  const second = secondSourceOf(difference.reason)
  const takenOver = takenOverAt(difference, now)

  if (second === undefined) {
    return {
      heading: `Wikipedia wijkt af: ${partLabels[difference.part]}`,
      keep: 'Houd onze invoer',
      note:
        hasReport && difference.part === 'goals'
          ? 'De doelpunten zijn van de wedstrijdgegevens en blijven staan. De import neemt Wikipedia hier nooit over. Heeft Wikipedia gelijk? Pas dan de gegevens aan.'
          : takenOver === undefined
            ? 'Onze invoer blijft staan tot je beslist. Het seizoen is voorbij of bijna voorbij, dus de import neemt Wikipedia niet vanzelf over.'
            : `Onze invoer blijft staan tot je beslist. Beslist niemand, dan neemt de import Wikipedia over op ${formatVersionTime(takenOver)}, als Wikipedia dan nog hetzelfde zegt.`,
      ours: 'Onze invoer',
      takeOver: 'Neem Wikipedia over',
      theirs: 'Wikipedia',
    }
  }

  // A match the editors added is theirs, and the page calls that "onze invoer" everywhere.
  const owner = match.dataSource === 'redactie' ? 'onze invoer' : sourceLabels[match.dataSource]

  return {
    heading: `${capital(sourceLabels[second])} wijkt af: ${partLabels[difference.part]}`,
    keep: `Houd ${owner}`,
    note: `De wedstrijd komt van ${sourceLabels[match.dataSource]}, en die waarde blijft staan tot je beslist. De import neemt hier niets vanzelf over.`,
    ours: capital(owner),
    takeOver: `Neem ${sourceLabels[second]} over`,
    theirs: capital(sourceLabels[second]),
  }
}
