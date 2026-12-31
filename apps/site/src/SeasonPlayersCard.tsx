import type { PublicMatch } from '@fansite/db/queries'

import { seasonOf } from '@fansite/db/season'
import { Card, CardLink, DataTable, Heading, PlayerFiguresTable, Text } from '@fansite/design-system'

import { competitionQuery, competitionWords } from './competition'
import { DataLine, missingData } from './DataLine'
import { scorersCoverage } from './matches'
import {
  assistCountsOf,
  assistsKnownEnough,
  cardsPartly,
  figureRows,
  type RecordFigures,
  twoYellowsSentence,
  unknownCardsNote,
  unknownMinutesNote,
} from './record-figures'
import { allPlayersAddress } from './season-page'
import { partlyLineUpSentences, playersWithoutLineUps, withEveryGoal } from './season-players'

const name = 'Spelers'

/** The anchor of the card, which follows its name. */
const cardId = 'spelers'

/** What the line under the table says when no match of the season has a line-up. */
const noLineUps = 'Van deze wedstrijden hebben we geen opstellingen.'

/** What the card calls each competition it counts. */
const words = {
  cup: { inCompetition: 'in de KNVB Beker', limit: 'alleen de beker' },
  europe: { inCompetition: 'in Europa', limit: 'alleen Europa' },
}

/**
 * The card "Spelers" of the page of a season of the cup (#2805) or of Europa
 * (#2806): the table of Speeltijd, counted over the matches of that competition in the season
 * (`figures`), on a soft card. With line-ups of only some of them, the goals and cards count
 * all of them (#2834, see `withEveryGoal`). Without a line-up of any of them, the table has the
 * goals and the cards alone, from `matches`, and no link to all figures. Without a scorer or a
 * card either, the card is a sentence.
 */
export function SeasonPlayersCard({
  competition,
  figures,
  matches,
  season,
  whole,
}: {
  competition: 'cup' | 'europe'
  figures: RecordFigures
  /** The matches of the competition in the season, the Schaal among the cup's, with goals. */
  matches: PublicMatch[]
  season: string
  /** The figures of the whole season; a nought of assists is judged on these. */
  whole: RecordFigures
}) {
  const lineUps = figures.known > 0
  const without = lineUps ? undefined : playersWithoutLineUps(matches, figures.players, competition)
  const coverage = scorersCoverage(matches, competition)
  const counted = withEveryGoal(figures, matches, competition)
  const shield = matches.some((match) => match.competition === 'Johan Cruijff Schaal')
  const { inCompetition, limit } = shield
    ? { inCompetition: `in ${competitionWords('cup', [])}`, limit: `alleen ${competitionWords('cup', [])}` }
    : words[competition]
  const caption = `Alle spelers die speelden voor sc Heerenveen ${inCompetition} van ${season}`
  const goalCaption = `De spelers van sc Heerenveen ${inCompetition} van ${season} met een doelpunt of een kaart`

  return (
    <Card aria-labelledby={cardId} surface="soft">
      <Heading anchor id={cardId} level={2}>
        {name}
      </Heading>
      {without === undefined ? (
        <>
          <DataTable.More about={`kolommen van ${name}`}>
            <PlayerFiguresTable
              caption={caption}
              rows={figureRows(counted.players, assistsKnownEnough(assistCountsOf(whole)), counted.everyGoal)}
            />
          </DataTable.More>
          {counted.everyGoal === undefined ? (
            <DataLine
              limits={[limit]}
              missing={[
                twoYellowsSentence,
                unknownMinutesNote(figures.players),
                missingData(figures.known, figures.played, 'de spelers'),
                cardsPartly(figures) && unknownCardsNote,
              ]}
            />
          ) : (
            <DataLine
              limits={[limit]}
              missing={[
                twoYellowsSentence,
                unknownMinutesNote(figures.players),
                ...partlyLineUpSentences(figures, matches, competition),
              ]}
            />
          )}
          <CardLink href={`${allPlayersAddress(season, seasonOf(new Date()))}${competitionQuery(competition)}`}>
            Alle cijfers
          </CardLink>
        </>
      ) : without.rows.length === 0 ? (
        <Text>Van deze wedstrijden hebben we geen opstellingen en geen doelpuntenmakers.</Text>
      ) : (
        <>
          <DataTable.More about={`kolommen van ${name}`}>
            {without.cards ? (
              <PlayerFiguresTable caption={goalCaption} lineUps={false} rows={without.rows} />
            ) : (
              <PlayerFiguresTable caption={goalCaption} cards={false} lineUps={false} rows={without.rows} />
            )}
          </DataTable.More>
          <DataLine
            limits={[limit]}
            missing={[
              without.cards && twoYellowsSentence,
              noLineUps,
              missingData(coverage.known, coverage.played, 'de doelpuntenmakers'),
              without.cards && cardsPartly(figures) && unknownCardsNote,
            ]}
          />
        </>
      )}
    </Card>
  )
}
