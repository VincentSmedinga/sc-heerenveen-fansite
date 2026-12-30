import { BarList, Card, CountryName, Heading, SplitBar, type SplitBarTone, Text } from '@fansite/design-system'
import { formatNumber } from '@fansite/design-system/number'

import { type CompetitionChoice, competitionWords } from './competition'
import { counted as countedWords, DataLine, missingData } from './DataLine'
import { countriesShown, type GoalGroups } from './goal-groups'
import { ListLink } from './ListPage'
import { allGoalCountriesPath } from './season-page'

/**
 * The goals per country, on the card and on its list page: each country in words
 * (`CountryName`) with the goals as text beside the bar, and a line that says that it is the
 * country of the scorer. `shown` leaves out all but the first countries. Without a goal of a
 * player whose country we know it is a sentence.
 */
export function CountryGoals({
  competition,
  competitions,
  coverage,
  groups,
  shown,
}: {
  competition: CompetitionChoice
  competitions: readonly string[]
  coverage?: Coverage | undefined
  groups: GoalGroups
  shown?: number
}) {
  if (groups.groups.length === 0) {
    return <Text>{`We kennen nog geen doelpunten per land van ${competitionWords(competition, competitions)}.`}</Text>
  }

  return (
    <>
      <BarList
        rows={groups.groups
          .slice(0, shown)
          .map(({ goals, key }) => ({ label: <CountryName country={key} />, value: goals }))}
        wide
      />
      <Text appearance="meta" className="hf-text-remark">
        Het land van de doelpuntenmaker. Eigen doelpunten tellen niet mee.
      </Text>
      <DataLine missing={[scorersMissing(coverage), traitMissing(groups, 'het land')]} />
    </>
  )
}

/**
 * The card Doelpunten per land: the five countries with the most goals (see `CountryGoals`). It
 * is soft, in the sidebar of the page with all seasons. With more than five countries it ends
 * with a link to the page that has them all.
 */
export function GoalsPerCountryCard({
  competition,
  competitions,
  coverage,
  groups,
}: {
  competition: CompetitionChoice
  /** The competitions of the matches counted, which name the league. */
  competitions: readonly string[]
  coverage?: Coverage | undefined
  groups: GoalGroups
}) {
  return (
    <Card aria-labelledby="doelpunten-per-land" surface="soft">
      <Heading anchor id="doelpunten-per-land" level={2}>
        Doelpunten per land
      </Heading>
      <CountryGoals
        competition={competition}
        competitions={competitions}
        coverage={coverage}
        groups={groups}
        shown={countriesShown}
      />
      {groups.groups.length > countriesShown ? (
        <ListLink competition={competition} path={allGoalCountriesPath}>
          {`Alle ${formatNumber(groups.groups.length)} landen`}
        </ListLink>
      ) : null}
    </Card>
  )
}

/** The lower limit of goals for a bar in parts: with fewer the card is a sentence. */
const fewestGoalsForBar = 4

/** The colour of each line in the bar: three blues, and grey for a goalkeeper. */
const lineTones: Record<string, SplitBarTone> = {
  aanvaller: 'whole',
  doelman: 'theirs',
  middenvelder: 'substituted',
  verdediger: 'came-on',
}

/** "een aanvaller": one of the line, as the sentence with the goals per line has it. */
const oneOfLine: Record<string, string> = {
  aanvaller: 'een aanvaller',
  doelman: 'een doelman',
  middenvelder: 'een middenvelder',
  verdediger: 'een verdediger',
}

/** For how many of the matches we know the scorers (see `scorersCoverage`). */
type Coverage = { known: number; played: number }

/**
 * The card Per linie: one bar in parts with the goals of each line (aanvallers, middenvelders,
 * verdedigers, doelmannen), its legend, and the same counts in a sentence for a screen reader.
 * A line without goals is not there. With fewer than four goals the sentence stands in place of
 * bar and legend. The bar only shows when we know the line of the scorer of every goal that
 * counts; else the card is one sentence. It is soft, on Doelpunten of Wedstrijden. Without a
 * goal of a player whose line we know it is a sentence too, which names a season that is over
 * (`over`). Without a `season` it counts all seasons.
 */
export function GoalsPerLineCard({
  competition,
  competitions,
  coverage,
  groups,
  over,
  season,
}: {
  competition: CompetitionChoice
  /** The competitions of the matches counted, which name the league. */
  competitions: readonly string[]
  /** For how many of the card's matches we know the scorers (see `scorersCoverage`). */
  coverage?: Coverage | undefined
  groups: GoalGroups
  /** The season when it is over, such as "2025/26"; the current one has none. */
  over?: string | undefined
  /** The season of the card; all seasons have none. */
  season?: string | undefined
}) {
  const complete = groups.counted === groups.total

  return (
    <Card aria-labelledby="per-linie" surface="soft">
      <Heading anchor id="per-linie" level={2}>
        Per linie
      </Heading>
      {groups.groups.length === 0 ? (
        <Text>
          {over === undefined
            ? `We kennen nog geen doelpunten per linie van ${competitionWords(competition, competitions)}.`
            : `Van ${over} kennen we geen doelpunten per linie van ${competitionWords(competition, competitions)}.`}
        </Text>
      ) : !complete ? (
        <Text>
          {season === undefined
            ? 'Niet van elk doelpunt kennen we de linie.'
            : `Van ${season} kennen we niet van elk doelpunt de linie.`}
        </Text>
      ) : (
        <LineFigures groups={groups} />
      )}
      <DataLine
        missing={[
          complete && groups.groups.length > 0 && 'De linie van de doelpuntenmaker. Eigen doelpunten tellen niet mee.',
          scorersMissing(coverage),
        ]}
      />
    </Card>
  )
}

const scorersMissing = (coverage: Coverage | undefined) =>
  coverage === undefined ? undefined : missingData(coverage.known, coverage.played, 'de doelpuntenmakers')

/**
 * Of how many goals we do not know the country of the scorer (or the scorer at all). Nothing
 * when the bars rest on every goal.
 */
const traitMissing = ({ counted, total }: GoalGroups, trait: string) =>
  missingData(counted, total, `${trait} van de doelpuntenmaker`, countedWords.goals)

/** The bar with its legend and the sentence for a screen reader, or the sentence alone. */
function LineFigures({ groups }: { groups: GoalGroups }) {
  const sentence = lineSentence(groups.groups)

  if (groups.total < fewestGoalsForBar) {
    return <Text>{sentence}</Text>
  }

  const parts = groups.groups.map(({ goals, key, name }) => ({
    count: goals,
    label: name,
    tone: lineTones[key] ?? 'theirs',
  }))

  return (
    <>
      <SplitBar numbers parts={parts} />
      <SplitBar.Legend parts={parts} />
      <Text className="hf-visually-hidden">{sentence}</Text>
    </>
  )
}

/** "2 doelpunten van aanvallers en 1 van een middenvelder." */
function lineSentence(groups: GoalGroups['groups']) {
  const parts = groups.map(({ goals, key, name }, index) => {
    const noun = index > 0 ? '' : goals === 1 ? ' doelpunt' : ' doelpunten'

    return `${formatNumber(goals)}${noun} van ${goals === 1 ? oneOfLine[key] : name.toLocaleLowerCase('nl')}`
  })

  return parts.length < 2 ? `${parts.join('')}.` : `${parts.slice(0, -1).join(', ')} en ${parts.at(-1)}.`
}
