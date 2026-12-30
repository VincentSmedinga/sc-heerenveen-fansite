import type { ReactNode } from 'react'

import {
  Card,
  hasShortGoal,
  Heading,
  List,
  MatchIcon,
  ShortGoal,
  ShortMatch,
  ShowAll,
  SignLegend,
  Text,
  Time,
} from '@fansite/design-system'

import type { AgainstMatch } from './player-against'

import { DataLine, whateverChosen } from './DataLine'
import { formatShortDay } from './match-format'
import { shootOutOf } from './match-result'
import { MetaLine } from './MetaLine'
import { signs } from './signs'

/** The id of the heading of the card, which the bar "Op deze pagina" links to. */
export const playerAgainstCardId = 'tegen-ons'

/** The line under the list of a player without a goal against us. */
export const againstNote = 'Alleen wedstrijden waarvan we de opstelling van de tegenstander kennen.'

/** The line under the list of a player who scored: a goal counts without a line-up too. */
export const againstScorerNote =
  'Wedstrijden zonder doelpunt staan er alleen als we de opstelling van de tegenstander kennen.'

/** How many matches the card shows before the button. */
const shownMatches = 5

const numberWords: Record<number, string> = {
  1: 'één',
  2: 'twee',
  3: 'drie',
  4: 'vier',
  5: 'vijf',
  6: 'zes',
  7: 'zeven',
  8: 'acht',
  9: 'negen',
  10: 'tien',
}

/**
 * The sentence above the list. For a player who scored against us it says how often, and
 * "voor hij hier kwam" or "nadat hij hier wegging" when every such goal fell before his first
 * season with us or after his last one (`seasons`); when it fits neither, or both, only "tegen
 * ons". For a player who didn't score it says how many matches he played.
 */
export function againstSentence(matches: readonly AgainstMatch[], seasons: readonly string[]) {
  const goals = matches.reduce((total, { goals: scored }) => total + scored.length, 0)

  if (goals === 0) {
    return `Hij speelde ${matches.length} ${matches.length === 1 ? 'wedstrijd' : 'wedstrijden'} tegen ons.`
  }

  const times = `${numberWords[goals] ?? goals} keer`
  const [first, ...rest] = seasons.toSorted()
  const last = rest.at(-1) ?? first
  const scoredIn = matches.filter((match) => match.goals.length > 0)

  if (first !== undefined && scoredIn.every(({ season }) => season < first)) {
    return `Voor hij hier kwam, scoorde hij ${times} tegen ons.`
  }
  if (last !== undefined && scoredIn.every(({ season }) => season > last)) {
    return `Nadat hij hier wegging, scoorde hij ${times} tegen ons.`
  }

  return `Hij scoorde ${times} tegen ons.`
}

/**
 * The card "Tegen ons" on the page of a player (issues 1545, 1086 and 2099): what he did
 * against us, as one list with lines of the matches (`matches`, in the order of
 * `againstNewestFirst`), with his goals under each. Above it stands one sentence, and it shows
 * the first five matches, the rest behind a button (`ShowAll`). The page has no card without
 * matches. The page of a match is linked where the address is known.
 */
export function PlayerAgainstCard({
  hasChoice = false,
  matches,
  matchHref,
  name,
  seasons,
}: {
  /** Whether the page has a choice of competition, which this card does not follow. */
  hasChoice?: boolean
  matches: readonly AgainstMatch[]
  /** The address of the page of a match, or `undefined` when it has none. */
  matchHref: (match: AgainstMatch) => string | undefined
  name: string
  /** The seasons he played for us, such as `2004/05`. */
  seasons: readonly string[]
}) {
  const scored = matches.some(({ goals }) => goals.length > 0)

  return (
    <Card aria-labelledby={playerAgainstCardId}>
      <Heading id={playerAgainstCardId} level={2}>
        Tegen ons
      </Heading>
      <Text>{againstSentence(matches, seasons)}</Text>
      <ShowAll moreLabel={`Toon alle ${matches.length} wedstrijden`} shown={shownMatches} total={matches.length}>
        <List aria-label={`De wedstrijden van ${name} tegen sc Heerenveen, de nieuwste eerst`} lines role="list">
          {matches.map((match) => (
            <List.Item key={match.id}>
              <ShortMatch
                extraTime={match.extraTime}
                goalsAgainst={match.goalsAgainst}
                goalsFor={match.goalsFor}
                home={match.home}
                href={matchHref(match)}
                neutral={match.neutral}
                opponent={match.club}
                stadium={match.stadium}
                {...shootOutOf(match)}
              />
              <AgainstMeta match={match} />
            </List.Item>
          ))}
        </List>
        <SignLegend items={matches.some(({ goals }) => goals.some(({ penalty }) => penalty)) ? [signs.penalty] : []} />
      </ShowAll>
      <DataLine
        limits={hasChoice ? whateverChosen('alle competities') : []}
        missing={[scored ? againstScorerNote : againstNote]}
      />
    </Card>
  )
}

/**
 * The second line of a match: the day without a weekday and with its year, the minutes he
 * played when we know them and then a part per goal (`ShortGoal`), with a middle dot between
 * them. When a goal has no minute and no score, the number of goals comes before the others, so
 * no goal is lost. The ball stands before each goal and before that number (issue 2490). A
 * screen reader hears the minutes with "gespeeld" and no dots, and "doelpunt" once for each
 * goal: before a goal, unless the number of goals has already said it.
 */
function AgainstMeta({ match: { day, goals, home, minutes } }: { match: AgainstMatch }) {
  const played = `${minutes} ${minutes === 1 ? 'minuut' : 'minuten'}`
  const counted = goals.some(({ minute, score }) => minute === undefined && score === undefined)
  const parts = [
    <Time dateTime={day}>{formatShortDay(day)}</Time>,
    ...(minutes === undefined
      ? []
      : [
          <>
            <Text aria-hidden="true" as="span">
              {played}
            </Text>
            <Text as="span" className="hf-visually-hidden">{`${played} gespeeld`}</Text>
          </>,
        ]),
    ...(counted
      ? [
          // Only the number stays with the ball: with large text the word may wrap.
          <>
            <WithBall>{goals.length}</WithBall> {goals.length === 1 ? 'doelpunt' : 'doelpunten'}
          </>,
        ]
      : []),
    ...goals.filter(hasShortGoal).map((goal) => {
      // A goal with only "str." has no minute or score to put a ball before. The number of
      // goals, which has a ball, counts it.
      if (goal.minute === undefined && goal.score === undefined) {
        return <ShortGoal {...goal} home={home} />
      }

      return (
        <WithBall>
          {counted ? null : (
            <Text as="span" className="hf-visually-hidden">
              {'Doelpunt, '}
            </Text>
          )}
          <ShortGoal {...goal} home={home} />
        </WithBall>
      )
    }),
  ]

  return <MetaLine parts={parts} />
}

/** A goal, or the number of goals, with the ball before it on the same line. */
function WithBall({ children }: { children: ReactNode }) {
  return (
    <Text as="span" style={{ whiteSpace: 'nowrap' }}>
      <MatchIcon name="goal" /> {children}
    </Text>
  )
}
