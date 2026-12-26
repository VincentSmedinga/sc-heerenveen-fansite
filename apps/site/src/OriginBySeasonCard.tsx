import { BarChart, Card, DataTable, Disclosure, Heading, Strong, Text } from '@fansite/design-system'
import { formatNumber, formatPercent } from '@fansite/design-system/number'

import type { SubjectSeasonLink } from './season-subject'

import { counted, DataLine, missingData } from './DataLine'
import { type OriginBySeason, originSentenceOf, originStoryOf } from './origin-by-season'

/** The sentence of the card when we know the country of no player of a squad. */
export const noCountries = 'We kennen het land van de spelers van de selectie nog niet.'

/** The footnote of a season in the table whose squad is probably not complete. */
const incompleteFootnote = 'De selectie is waarschijnlijk niet compleet.'

/**
 * The numbers under a chart of the seasons: the first season, the last, and each season with
 * which a decade starts, such as `2000/01`. All of them may drop out on a narrow chart. The
 * card Leeftijd van de selectie uses them too.
 */
export const axisLabelsOf = (seasons: readonly string[]) =>
  seasons.flatMap((season, index) =>
    index === 0 || index === seasons.length - 1 || season.slice(3, 4) === '0'
      ? [{ at: index + 0.5, optional: true, text: season }]
      : [],
  )

/**
 * The card Herkomst door de jaren, across Selecties of Spelers: a bar per season with a squad,
 * as high as the share of its players with a country that come from abroad, on a scale of 0 to
 * 100 percent. A season whose squad is probably not complete has a hatched bar, and the legend
 * under the chart counts them. The chart is hidden from a screen reader: the sentence above it
 * tells the first season and the one with the highest share of a probably complete squad, and
 * the table behind the fold has every season, with a footnote at a season whose squad is
 * probably not complete. A season in the table links to its page Spelers (#2649); the chart has
 * no link, as it is hidden. Each bar has a tooltip with the season and the share. The line of
 * data says of how many players we don't know the country. When we know the country of no
 * player of a squad, the card has its heading and one sentence, so its anchor stays. Without a
 * squad there is no card.
 */
export function OriginBySeasonCard({
  origin,
  seasonHref,
}: {
  origin: OriginBySeason
  seasonHref: SubjectSeasonLink['href']
}) {
  const { missing, players, seasons } = origin

  if (seasons.length === 0) {
    return null
  }

  const heading = (
    <Heading anchor id="herkomst-door-de-jaren" level={2}>
      Herkomst door de jaren
    </Heading>
  )

  // Without a country the card keeps its heading, so a link to its anchor still works.
  if (seasons.every(({ share }) => share === undefined)) {
    return (
      <Card aria-labelledby="herkomst-door-de-jaren">
        {heading}
        <Text>{noCountries}</Text>
      </Card>
    )
  }

  const incomplete = seasons.filter((season) => season.incomplete).length

  return (
    <Card aria-labelledby="herkomst-door-de-jaren">
      {heading}
      <Text>{originSentenceOf(originStoryOf(seasons))}</Text>
      <BarChart
        axis={{ labels: axisLabelsOf(seasons.map(({ season }) => season)) }}
        bars={seasons.map(({ incomplete: hatched, season, share }) =>
          share === undefined
            ? null
            : {
                hatched,
                tone: 'plain',
                tooltip: (
                  <>
                    {`${season}: `}
                    <Strong>{formatPercent(share)}</Strong>
                  </>
                ),
                value: share * 100,
              },
        )}
        max={100}
        ticks={[0, 50, 100]}
        tickText={(value) => formatPercent(value / 100)}
      />
      {incomplete > 0 && (
        <Text appearance="meta">
          {`Gearceerd: een seizoen waarvan de selectie waarschijnlijk niet compleet is. ${formatNumber(incomplete)} van de ${formatNumber(seasons.length)}.`}
        </Text>
      )}
      <Disclosure summary="Per seizoen">
        <DataTable.More about="kolommen van Herkomst door de jaren">
          <DataTable
            caption="Het aantal spelers in de selectie van sc Heerenveen per seizoen, hoeveel daarvan buitenlands waren en hun aandeel"
            // The seasons sort from old to new, not on the letters of the row.
            // On narrow screens the players go behind the button, and on the narrowest the
            // foreign players too, so the table fits on 320 pixels with the share.
            columns={[
              { date: true, name: 'Seizoen' },
              { more: 'narrow', name: 'Spelers' },
              { more: 'narrowest', name: 'Buitenlands' },
              'Aandeel',
            ]}
            rows={seasons.toReversed().map(({ foreign, incomplete: unsure, known, season, share }) => {
              const href = seasonHref(season)

              const unknown = { missing: 'niet bekend' }

              return {
                // Without a player with a country, each of the three would be a false 0.
                cells:
                  share === undefined
                    ? [unknown, unknown, unknown]
                    : [known, foreign, { sortValue: share, text: formatPercent(share) }],
                ...(unsure ? { footnote: incompleteFootnote } : {}),
                header: season,
                ...(href === undefined ? {} : { href, linkPrefix: 'Spelers van' }),
                sortHeader: season,
              }
            })}
          />
        </DataTable.More>
        {seasons.some(({ share }) => share === undefined) && (
          <Text appearance="meta">Een streepje: van dat seizoen kennen we van geen speler het land.</Text>
        )}
      </Disclosure>
      <DataLine missing={[missingData(players - missing, players, 'het land', counted.players)]} />
    </Card>
  )
}
