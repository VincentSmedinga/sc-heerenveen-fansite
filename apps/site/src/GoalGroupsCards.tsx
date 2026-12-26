import { BarList, Card, CountryName, Heading, Text } from '@fansite/design-system'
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
  groups,
  shown,
}: {
  competition: CompetitionChoice
  competitions: readonly string[]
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
      <Text appearance="meta">Het land van de doelpuntenmaker. Eigen doelpunten tellen niet mee.</Text>
      <Basis groups={groups} trait="het land" />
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
  groups,
}: {
  competition: CompetitionChoice
  /** The competitions of the matches counted, which name the league. */
  competitions: readonly string[]
  groups: GoalGroups
}) {
  return (
    <Card aria-labelledby="doelpunten-per-land" surface="soft">
      <Heading anchor id="doelpunten-per-land" level={2}>
        Doelpunten per land
      </Heading>
      <CountryGoals competition={competition} competitions={competitions} groups={groups} shown={countriesShown} />
      {groups.groups.length > countriesShown ? (
        <ListLink competition={competition} path={allGoalCountriesPath}>
          {`Alle ${formatNumber(groups.groups.length)} landen`}
        </ListLink>
      ) : null}
    </Card>
  )
}

/**
 * The card Doelpunten per linie: a bar per line (aanvallers, middenvelders, verdedigers,
 * doelmannen) with the goals as text beside it. A line without goals is not there. It is soft,
 * in the sidebar. Without a goal of a player whose line we know it is a sentence, which names a
 * season that is over (`over`).
 */
export function GoalsPerLineCard({
  competition,
  competitions,
  groups,
  over,
}: {
  competition: CompetitionChoice
  /** The competitions of the matches counted, which name the league. */
  competitions: readonly string[]
  groups: GoalGroups
  /** The season when it is over, such as "2025/26"; the current one has none. */
  over?: string | undefined
}) {
  return (
    <Card aria-labelledby="doelpunten-per-linie" surface="soft">
      <Heading anchor id="doelpunten-per-linie" level={2}>
        Doelpunten per linie
      </Heading>
      {groups.groups.length === 0 ? (
        <Text>
          {over === undefined
            ? `We kennen nog geen doelpunten per linie van ${competitionWords(competition, competitions)}.`
            : `Van ${over} kennen we geen doelpunten per linie van ${competitionWords(competition, competitions)}.`}
        </Text>
      ) : (
        <>
          <BarList rows={groups.groups.map(({ goals, name }) => ({ label: name, value: goals }))} wide />
          <Text appearance="meta">De linie van de doelpuntenmaker. Eigen doelpunten tellen niet mee.</Text>
          <Basis groups={groups} trait="de linie" />
        </>
      )}
    </Card>
  )
}

/**
 * The sentence under a card that says of how many goals we do not know the line or the country
 * of the scorer (or the scorer at all). It is left out when the bars rest on every goal.
 */
function Basis({ groups, trait }: { groups: GoalGroups; trait: string }) {
  const { counted, total } = groups

  return <DataLine missing={[missingData(counted, total, `${trait} van de doelpuntenmaker`, countedWords.goals)]} />
}
