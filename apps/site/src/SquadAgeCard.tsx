import {
  BarChart,
  Card,
  DataTable,
  Disclosure,
  Heading,
  legendOf,
  SignLegend,
  Strong,
  Text,
} from '@fansite/design-system'
import { formatNumber } from '@fansite/design-system/number'
import { type CSSProperties } from 'react'

import type { SubjectSeasonLink } from './season-subject'

import { counted, DataLine, missingData } from './DataLine'
import { ageScaleOf, ageText, type SquadAge, squadAgeSentenceOf, squadAgeStoryOf } from './squad-age'

/**
 * The numbers under a chart of the seasons: the first season, the last, and each season with
 * which a decade starts, such as `2000/01`. All of them may drop out on a narrow chart.
 */
const axisLabelsOf = (seasons: readonly string[]) =>
  seasons.flatMap((season, index) =>
    index === 0 || index === seasons.length - 1 || season.slice(3, 4) === '0'
      ? [{ at: index + 0.5, optional: true, text: season }]
      : [],
  )

/** The sentence of the card when we know the full birth date of no player of a squad. */
export const noBirthDates = 'We kennen de geboortedatum van de spelers van de selectie nog niet.'

/**
 * The sentence of the card when we know some birth dates, but no squad has the three that give
 * it an age (see `fewestBirthDates`).
 */
export const tooFewBirthDates =
  'We kennen de geboortedatum van te weinig spelers per selectie om een leeftijd te tonen.'

/** The footnote of a season in the table whose squad is probably not complete. */
const incompleteFootnote = 'De selectie is waarschijnlijk niet compleet.'

/**
 * The card Leeftijd van de selectie, in the second column of Selecties of Spelers: a line
 * through the average age of the squad on 1 September of each season, over a `BarChart` without
 * bars whose scale starts just under the lowest average and ends just above the highest, with a
 * number at each line across (`ageScaleOf`). A season whose squad is probably
 * not complete is a dotted stretch of the line (`apart`), and the legend under the chart counts
 * them; a season with fewer than three known birth dates has no point, and a dash in the table.
 * The chart is hidden from a screen reader: the sentence above it tells the first season and
 * the youngest probably complete squad, and the table behind the fold has every season, with a
 * footnote at a season whose squad is probably not complete. A season in the table links to its
 * page Spelers (#2649); the chart has no link, as it is hidden. Each point has a tooltip with
 * the season and the age. The line of data says of how many players we don't know the full
 * birth date. The card shows no name and no birth date. When no squad has an age, the card has
 * its heading and one sentence, which says whether we know no birth date or too few, so its
 * anchor stays. Without a squad there is no card.
 */
export function SquadAgeCard({ age, seasonHref }: { age: SquadAge; seasonHref: SubjectSeasonLink['href'] }) {
  const { missing, players, seasons } = age

  if (seasons.length === 0) {
    return null
  }

  const heading = (
    <Heading anchor id="leeftijd-van-de-selectie" level={2}>
      Leeftijd van de selectie
    </Heading>
  )

  // Without an age the card keeps its heading, so a link to its anchor still works.
  if (seasons.every(({ average }) => average === undefined)) {
    return (
      <Card aria-labelledby="leeftijd-van-de-selectie">
        {heading}
        <Text>{seasons.every(({ known }) => known === 0) ? noBirthDates : tooFewBirthDates}</Text>
      </Card>
    )
  }

  const incomplete = seasons.filter((season) => season.incomplete).length
  const scale = ageScaleOf(seasons.flatMap(({ average }) => average ?? []))

  return (
    <Card aria-labelledby="leeftijd-van-de-selectie">
      {heading}
      <Text>{squadAgeSentenceOf(squadAgeStoryOf(seasons))}</Text>
      <BarChart
        axis={{ labels: axisLabelsOf(seasons.map(({ season }) => season)) }}
        bars={seasons.map(() => null)}
        max={scale.max}
        min={scale.min}
        style={{ '--hf-bar-chart-height': '8rem' } as CSSProperties}
        ticks={scale.ticks}
      >
        <BarChart.Trend
          apart={seasons.map(({ average, incomplete: dotted }) => (dotted ? (average ?? null) : null))}
          labels={seasons.map(({ average, season }) =>
            average === undefined ? null : (
              <>
                {`${season}: `}
                <Strong>{`${ageText(average)} jaar`}</Strong>
              </>
            ),
          )}
          values={seasons.map(({ average, incomplete: dotted }) => (dotted ? null : (average ?? null)))}
        />
      </BarChart>
      <SignLegend
        notes={[
          incomplete > 0 &&
            `Gestippeld: een seizoen waarvan de selectie waarschijnlijk niet compleet is. ${formatNumber(incomplete)} van de ${formatNumber(seasons.length)}.`,
        ]}
      />
      <Disclosure summary="Per seizoen">
        <DataTable.More about="kolommen van Leeftijd van de selectie">
          <DataTable
            caption="De gemiddelde leeftijd van de selectie van sc Heerenveen op 1 september per seizoen, met het aantal spelers in de selectie"
            // The seasons sort from old to new, not on the letters of the row.
            // On the narrowest screens the players go behind the button, so the table fits
            // on 320 pixels with the age.
            columns={[{ date: true, name: 'Seizoen' }, { more: 'narrowest', name: 'Spelers' }, 'Leeftijd']}
            contextRowHeaders
            legend={legendOf(
              [],
              [
                seasons.some(({ average }) => average === undefined) &&
                  'Een streepje: van dat seizoen kennen we te weinig geboortedatums.',
              ],
            )}
            rows={seasons.toReversed().map(({ average, incomplete: unsure, players: squad, season }) => {
              const href = seasonHref(season)

              return {
                cells: [
                  squad,
                  average === undefined
                    ? // Fewer than three birth dates give no age (see `fewestBirthDates`).
                      { missing: 'niet bekend' }
                    : { sortValue: average, text: ageText(average) },
                ],
                ...(unsure ? { footnote: incompleteFootnote } : {}),
                header: season,
                ...(href === undefined ? {} : { href, linkPrefix: 'Spelers van' }),
                sortHeader: season,
              }
            })}
          />
        </DataTable.More>
      </Disclosure>
      <DataLine missing={[missingData(players - missing, players, 'de volledige geboortedatum', counted.players)]} />
    </Card>
  )
}
