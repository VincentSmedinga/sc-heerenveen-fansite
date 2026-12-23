import type { Match } from '@fansite/db/schema'

import { phaseOf } from '@fansite/db/match-reports'
import { formatNumber } from '@fansite/design-system/number'

import type { MatchQuotes } from '#src/MatchQuotesCard'

import { matchMeta } from '#src/match-format'

import type { ReportPreviewMatch } from './report-preview'

/**
 * What the preview next to the form needs of the match, written out as the public page
 * writes it: the line above the result and the facts of the card Gegevens, whether there was
 * extra time, the score after 90 minutes and the result of the shoot-out, and the quotes of
 * forum members the match has. They come from the match, not from the form. The one
 * difference with the public page: the referee is the text of the source, which the admin
 * keeps (#2241), not the name from `referees`.
 */
export function previewMatchOf(
  match: Match,
  now: Date,
  opponentColour: null | string,
  quotes?: MatchQuotes,
): ReportPreviewMatch {
  const phase = phaseOf(match, now)
  const meta = matchMeta(match, now, phase === undefined)
  const facts: ReportPreviewMatch['facts'] = []

  if (match.stadium !== null) {
    facts.push({ label: 'Stadion', value: match.stadium })
  }

  if (match.attendance !== null) {
    facts.push({
      label: 'Toeschouwers',
      value: match.attendance === 0 ? 'Zonder publiek' : formatNumber(match.attendance),
    })
  }

  if (match.referee !== null) {
    facts.push({ label: 'Scheidsrechter', value: match.referee })
  }

  return {
    afterNinety:
      match.afterNinetyFor !== null && match.afterNinetyAgainst !== null
        ? { against: match.afterNinetyAgainst, for: match.afterNinetyFor }
        : null,
    extraTime: match.extraTime,
    facts,
    home: match.home,
    meta: `${meta.date}${meta.rest}`,
    opponent: match.opponent,
    opponentColour,
    ...(phase === undefined ? {} : { phase }),
    penalties:
      match.penaltiesFor !== null && match.penaltiesAgainst !== null
        ? { against: match.penaltiesAgainst, for: match.penaltiesFor }
        : null,
    ...(quotes === undefined ? {} : { quotes }),
  }
}
