import { Card, Disclosure, FigureList, Heading, Link, List, ShortMatch, Text, Time } from '@fansite/design-system'
import { Fragment } from 'react'

import type { AgainstMatch } from './player-against'
import type { AsideGoal } from './player-aside'
import type { CareerMatch } from './player-seasons'

import { formatShortDay } from './match-format'
import { dayText, matchTitle, minuteText } from './player-career'

/** The id of the heading of the card, which the bar "Op deze pagina" links to. */
export const playerAgainstCardId = 'tegen-ons'

/** The line under the list: the list has only what the reports of the opponent show. */
export const againstNote = 'Alleen wedstrijden waarvan we de opstelling van de tegenstander kennen.'

/** "3 wedstrijden, 1 doelpunt": the figures of the matches. */
export function againstSummary(matches: readonly AgainstMatch[]) {
  const goals = matches.reduce((total, { goals: scored }) => total + scored, 0)

  return `${matches.length} ${matches.length === 1 ? 'wedstrijd' : 'wedstrijden'}, ${goals} ${goals === 1 ? 'doelpunt' : 'doelpunten'}`
}

/**
 * The card "Tegen ons" on the page of a player (issues 1545 and 1086): what he did against us.
 * It has on top the goals he scored against us (`goals`, from the goals of the seasons) and,
 * under them, one line with the matches and goals of the matches we know from the reports of
 * the opponent (`matches`, in the order of `againstNewestFirst`) with those matches as a
 * list with lines behind a Disclosure. Either part can be missing; the page has no card when
 * both are. The page of a match is linked where the address is known.
 */
export function PlayerAgainstCard({
  goalHref,
  goals,
  matches,
  matchHref,
  name,
}: {
  /** The address of the page of the match of a goal, or `undefined` when it has none. */
  goalHref: (match: CareerMatch) => string | undefined
  goals: undefined | { goals: readonly AsideGoal[]; intro: string }
  matches: readonly AgainstMatch[] | undefined
  /** The address of the page of a match, or `undefined` when it has none. */
  matchHref: (match: AgainstMatch) => string | undefined
  name: string
}) {
  return (
    <Card aria-labelledby={playerAgainstCardId}>
      <Heading id={playerAgainstCardId} level={2}>
        Tegen ons
      </Heading>
      {goals === undefined ? null : (
        <>
          <Text>{goals.intro}</Text>
          <FigureList>
            {goals.goals.map((goal) => {
              const href = goalHref(goal.match)
              const title = matchTitle(goal.match, true)

              return (
                <FigureList.Item
                  figure={minuteText(goal) ?? ''}
                  key={`${goal.match.id}-${goal.minute ?? 'x'}`}
                  note={dayText(goal.match.matchDate)}
                >
                  {href === undefined ? title : <Link href={href}>{title}</Link>}
                </FigureList.Item>
              )
            })}
          </FigureList>
        </>
      )}
      {matches === undefined ? null : (
        <>
          <Text>{`Hij speelde ${againstSummary(matches)} tegen ons.`}</Text>
          <Disclosure summary="Per wedstrijd">
            <List aria-label={`De wedstrijden van ${name} tegen sc Heerenveen, de nieuwste eerst`} lines role="list">
              {matches.map((match) => (
                <List.Item key={match.id}>
                  <ShortMatch
                    goalsAgainst={match.goalsAgainst}
                    goalsFor={match.goalsFor}
                    home={match.home}
                    href={matchHref(match)}
                    opponent={match.club}
                  />
                  <AgainstMeta match={match} />
                </List.Item>
              ))}
            </List>
            <Text appearance="meta">{againstNote}</Text>
          </Disclosure>
        </>
      )}
    </Card>
  )
}

/**
 * A part of the second line stays on one line with the dot after it, so the line only breaks
 * between two parts. It wraps in itself only where it is wider than the whole line, as with
 * large text on a narrow phone. A no-break space would not do: with large text the browser
 * hyphenates, and it would split "minuten" at the end of a line.
 */
const partStyle = { display: 'inline-block' }

/**
 * The second line of a match: the day without a weekday and with its year, the minutes he
 * played and, when he scored, his goals, with a middle dot between them. A screen reader hears
 * the minutes with "gespeeld" and no dots.
 */
function AgainstMeta({ match: { day, goals, minutes } }: { match: AgainstMatch }) {
  const played = `${minutes} ${minutes === 1 ? 'minuut' : 'minuten'}`
  const parts = [
    <Time dateTime={day}>{formatShortDay(day)}</Time>,
    <>
      <Text aria-hidden="true" as="span">
        {played}
      </Text>
      <Text as="span" className="hf-visually-hidden">{`${played} gespeeld`}</Text>
    </>,
    ...(goals > 0 ? [`${goals} ${goals === 1 ? 'doelpunt' : 'doelpunten'}`] : []),
  ]

  return (
    <Text appearance="meta">
      {parts.map((part, index) => (
        <Fragment key={index}>
          <Text as="span" style={partStyle}>
            {part}
            {index < parts.length - 1 ? (
              <>
                <Text aria-hidden="true" as="span">
                  {'\u00a0·'}
                </Text>
                <Text as="span" className="hf-visually-hidden">
                  ,
                </Text>
              </>
            ) : null}
          </Text>{' '}
        </Fragment>
      ))}
    </Text>
  )
}
