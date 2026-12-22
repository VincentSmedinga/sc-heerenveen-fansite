import type { PublicMatch } from '@fansite/db/queries'

import { isAtHome, isAway } from '@fansite/db/venue'
import { Card, CardColumns, Heading, Link, List, Text } from '@fansite/design-system'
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
 * The two lists of the card De nul gehouden for one season (#2002), Thuis and Uit, which the
 * large card on Wedstrijden › Doelpunten and the small one on Spelers both show. `sheets` are
 * the clean sheets of `cleanSheetsOf`, newest first, and each list keeps that order. Each part
 * has a heading of level 3, under the card's of level 2, and a list that the heading names;
 * a part without a match says "Geen.". A clean sheet on neutral ground (#1855) is in neither
 * part. The ids of the headings start with `id`, the id of the
 * card's heading, so they are unique on the page; they are not anchors to share. The parts
 * stand side by side also in a narrow card and on a phone (`CardColumns` with `compact`), and
 * one under the other only under large text; Thuis is on the left and comes first in the code.
 * A line is the opponent and the score, the home club's goals first, and under it a small line
 * with the competition and the round (see `SheetLine`), in a list with a thin line above each
 * match and no markers (`List` with `lines`). A line under the lists gives the full words of
 * "n.v." and "n.s." when a match uses them, as `MatchLegend` does.
 */
export function CleanSheetLists({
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
  const parts = [
    { id: `${id}-thuis`, label: 'Thuis', sheets: sheets.filter(isAtHome) },
    { id: `${id}-uit`, label: 'Uit', sheets: sheets.filter(isAway) },
  ]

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
      <CardColumns compact>
        {parts.map((part) => (
          <Card as="div" key={part.id} surface="transparent">
            <Heading id={part.id} level={3}>
              {part.label}
            </Heading>
            {part.sheets.length === 0 ? (
              <Text>Geen.</Text>
            ) : (
              <List aria-labelledby={part.id} lines role="list">
                {part.sheets.map((sheet) => (
                  <List.Item key={`${sheet.matchDate}-${sheet.competition}-${sheet.round}`}>
                    <SheetLine href={reportAddresses?.get(`${sheet.competition}|${sheet.round}`)} sheet={sheet} />
                  </List.Item>
                ))}
              </List>
            )}
          </Card>
        ))}
      </CardColumns>
      {legend.length > 0 ? <Text appearance="meta">{legend.join(', ')}</Text> : null}
    </>
  )
}

/**
 * One clean sheet: the opponent and the score, as "Ajax 2–0" at home and "Ajax 0–2" away, and
 * after extra time or a shoot-out the same words as `Match` writes, such as "n.v." or
 * "(4–2 n.s.)". A screen reader hears the side before the opponent and the score in words, as
 * "thuis tegen Ajax, 2 tegen 0", so the line says which match it is outside its list too. It
 * is a link only when the match has a page of its own (`href`), whose name ends with "verslag".
 * Under it, small and grey, stand the competition and the round, and no day or stadium.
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
      <Text as="span" className="hf-visually-hidden">
        {`${sheet.neutral ? 'op neutraal terrein' : home ? 'thuis' : 'uit'} tegen `}
      </Text>
      {`${sheet.opponent} `}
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
