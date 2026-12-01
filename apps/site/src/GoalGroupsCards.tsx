import { BarList, Card, CountryName, Heading, Text } from '@fansite/design-system'

import type { GoalGroups } from './goal-groups'

import { type CompetitionChoice, competitionWords } from './competition'
import { counted as countedWords, DataLine, missingData } from './DataLine'

/**
 * The card Doelpunten per land: the five countries with the most goals, each with the country
 * in words (`CountryName`) and the goals as text beside the bar. A line says that it is the
 * country of the scorer. It is soft, in the sidebar of the page with all seasons.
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
      {groups.groups.length === 0 ? (
        <Text>{`We kennen nog geen doelpunten per land van ${competitionWords(competition, competitions)}.`}</Text>
      ) : (
        <>
          <BarList
            rows={groups.groups.map(({ goals, key }) => ({ label: <CountryName country={key} />, value: goals }))}
            wide
          />
          <Text appearance="meta">Het land van de doelpuntenmaker. Eigen doelpunten tellen niet mee.</Text>
          <Basis groups={groups} trait="het land" />
        </>
      )}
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
