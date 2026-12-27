import type { PublicMatch } from '@fansite/db/queries'

import { List, ShortMatch, Text } from '@fansite/design-system'

import type { ReportAddresses } from './report-data'

import { shortMatchProps } from './short-match-props'

/** A clean sheet: a played match with both scores, of which the opponent's is 0. */
type Sheet = Pick<
  PublicMatch,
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

/**
 * The list of the card De nul gehouden for one season (#2002, #2546), which the large card on
 * Wedstrijden › Doelpunten and the small one on Spelers both show. `sheets` are the clean
 * sheets of `cleanSheetsOf`, newest first, and the list keeps that order. The list is named by
 * `id`, the id of the heading of the card, and has a thin line above each match and no markers
 * (`List` with `lines`). A line is the match as a `ShortMatch` (#2644) and under it a small
 * line with the competition and the round (see `SheetLine`). A line under the list gives the
 * full words of "n.v." and "n.s." when a match uses them, as `MatchLegend` does.
 */
export function CleanSheetList({
  id,
  reportAddresses,
  sheets,
}: {
  /** The id of the heading of the card. */
  id: string
  /** The addresses of the pages of the matches of the season, by `<competition>|<round>`. */
  reportAddresses?: ReportAddresses | undefined
  sheets: readonly Sheet[]
}) {
  const shootOut = sheets.some((sheet) => sheet.penaltiesFor !== null && sheet.penaltiesAgainst !== null)
  // After a shoot-out the line says "n.s." and no "n.v.".
  const extraTime = sheets.some((sheet) => sheet.extraTime && sheet.penaltiesFor === null)
  const legend = [extraTime && 'n.v. na verlenging', shootOut && 'n.s. na strafschoppen'].filter(
    (part) => part !== false,
  )

  return (
    <>
      <List aria-labelledby={id} lines role="list">
        {sheets.map((sheet) => {
          const key = `${sheet.competition}|${sheet.round}`

          return (
            <List.Item key={`${sheet.matchDate}-${sheet.competition}-${sheet.round}`}>
              <SheetLine
                href={reportAddresses?.get(key)}
                sheet={sheet}
                withoutReport={reportAddresses?.withoutReport?.has(key) === true}
              />
            </List.Item>
          )
        })}
      </List>
      {legend.length > 0 ? <Text appearance="meta">{legend.join(', ')}</Text> : null}
    </>
  )
}

/**
 * One clean sheet: the match as a `ShortMatch`, a link only when the match has a page of its
 * own (`href`), whose name then ends with "verslag", or with "wedstrijd" for the page of a
 * match without a report (#2744). Under it, small and grey, stand the competition and the
 * round, and no day or stadium.
 */
function SheetLine({ href, sheet, withoutReport }: { href: string | undefined; sheet: Sheet; withoutReport: boolean }) {
  const kind = withoutReport ? 'wedstrijd' : 'verslag'

  return (
    <>
      <Text>
        <ShortMatch {...shortMatchProps(sheet)} href={href} linkContext={href === undefined ? undefined : kind} />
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
