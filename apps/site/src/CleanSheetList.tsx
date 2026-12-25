import type { PublicMatch } from '@fansite/db/queries'

import { Link, List, Text } from '@fansite/design-system'
import { homeFirst } from '@fansite/design-system/score'

/** A clean sheet: a played match with both scores, of which the opponent's is 0. */
type Sheet = Pick<
  PublicMatch,
  | 'afterNinetyAgainst'
  | 'afterNinetyFor'
  | 'competition'
  | 'extraTime'
  | 'goalsAgainst'
  | 'goalsFor'
  | 'home'
  | 'matchDate'
  | 'neutral'
  | 'opponent'
  | 'penaltiesAgainst'
  | 'penaltiesFor'
  | 'round'
>

/** The dash of a visible score, with a word joiner, so a narrow column never breaks a score. */
const dash = '–\u2060'

/** The two numbers of a score from the home club's side, such as `2–0`, with `between`. */
const sides = (home: boolean, ours: number, theirs: number, between: string) =>
  homeFirst(home, ours, theirs).join(between)

/**
 * The list of the card De nul gehouden for one season (#2002, #2546), which the large card on
 * Wedstrijden › Doelpunten and the small one on Spelers both show. `sheets` are the clean
 * sheets of `cleanSheetsOf`, newest first, and the list keeps that order. The list is named by
 * `id`, the id of the heading of the card, and has a thin line above each match and no markers
 * (`List` with `lines`). A line is the opponent, "thuis", "uit" or "neutraal" and the score,
 * the home club's goals first, and under it a small line with the competition and the round
 * (see `SheetLine`). A line under the list gives the full words of "n.v." and "n.s." when a
 * match uses them, as `MatchLegend` does.
 */
export function CleanSheetList({
  id,
  reportAddresses,
  sheets,
}: {
  /** The id of the heading of the card. */
  id: string
  /** The addresses of the pages of the matches of the season, by `<competition>|<round>`. */
  reportAddresses?: ReadonlyMap<string, string> | undefined
  sheets: readonly Sheet[]
}) {
  const shootOut = sheets.some((sheet) => sheet.penaltiesFor !== null && sheet.penaltiesAgainst !== null)
  // A shoot-out is written without "n.v.", unless the score after 90 minutes follows it.
  const extraTime = sheets.some(
    (sheet) =>
      sheet.extraTime &&
      ((sheet.afterNinetyFor !== null && sheet.afterNinetyAgainst !== null) || sheet.penaltiesFor === null),
  )
  const legend = [extraTime && 'n.v. na verlenging', shootOut && 'n.s. na strafschoppen'].filter(
    (part) => part !== false,
  )

  return (
    <>
      <List aria-labelledby={id} lines role="list">
        {sheets.map((sheet) => (
          <List.Item key={`${sheet.matchDate}-${sheet.competition}-${sheet.round}`}>
            <SheetLine href={reportAddresses?.get(`${sheet.competition}|${sheet.round}`)} sheet={sheet} />
          </List.Item>
        ))}
      </List>
      {legend.length > 0 ? <Text appearance="meta">{legend.join(', ')}</Text> : null}
    </>
  )
}

/**
 * One clean sheet: the opponent, the side and the score, as "Ajax thuis 2–0", "Ajax uit 0–2"
 * or "Ajax neutraal 2–0" (#1855), and after extra time or a shoot-out the same words as
 * `Match` writes, such as "n.v." or "(4–2 n.s.)". A screen reader hears the score in words, as
 * "Ajax thuis, 2 tegen 0". It is a link only when the match has a page of its own (`href`),
 * whose name ends with "verslag". Under it, small and grey, stand the competition and the
 * round, and no day or stadium.
 */
function SheetLine({ href, sheet }: { href: string | undefined; sheet: Sheet }) {
  const { afterNinetyAgainst, afterNinetyFor, extraTime, home, penaltiesAgainst, penaltiesFor } = sheet
  // Only played matches with both scores are clean sheets, so these are numbers.
  const goalsFor = sheet.goalsFor ?? 0
  const goalsAgainst = sheet.goalsAgainst ?? 0
  const shootOut = penaltiesFor !== null && penaltiesAgainst !== null
  const afterNinety = extraTime && afterNinetyFor !== null && afterNinetyAgainst !== null
  const shown = [
    sides(home, goalsFor, goalsAgainst, dash),
    afterNinety
      ? ` n.v.\u00a0(${sides(home, afterNinetyFor, afterNinetyAgainst, dash)})${
          shootOut ? `, ${sides(home, penaltiesFor, penaltiesAgainst, dash)}\u00a0n.s.` : ''
        }`
      : shootOut
        ? ` (${sides(home, penaltiesFor, penaltiesAgainst, dash)}\u00a0n.s.)`
        : extraTime
          ? ' n.v.'
          : '',
  ].join('')
  const hidden = [
    sides(home, goalsFor, goalsAgainst, ' tegen '),
    [
      extraTime && (afterNinety || !shootOut) ? 'na verlenging' : undefined,
      afterNinety ? `na 90 minuten ${sides(home, afterNinetyFor, afterNinetyAgainst, ' tegen ')}` : undefined,
      shootOut ? `na strafschoppen ${sides(home, penaltiesFor, penaltiesAgainst, ' tegen ')}` : undefined,
    ]
      .filter((part) => part !== undefined)
      .join('; '),
  ]
    .filter((part) => part !== '')
    .join(', ')

  const line = (
    <>
      {`${sheet.opponent} ${sheet.neutral ? 'neutraal' : home ? 'thuis' : 'uit'} `}
      <Text aria-hidden="true" as="span">
        {shown}
      </Text>
      <Text as="span" className="hf-visually-hidden">
        {`, ${hidden}`}
      </Text>
    </>
  )

  return (
    <>
      <Text>
        {href === undefined ? (
          line
        ) : (
          <Link href={href}>
            {line}
            <Text as="span" className="hf-visually-hidden">
              , verslag
            </Text>
          </Link>
        )}
      </Text>
      <Text appearance="meta">
        {sheet.competition}{' '}
        <Text aria-hidden="true" as="span">
          ·
        </Text>{' '}
        {sheet.round}
      </Text>
    </>
  )
}
