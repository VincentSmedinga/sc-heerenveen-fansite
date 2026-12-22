import {
  Card,
  Disclosure,
  Heading,
  Link,
  List,
  StreakTable,
  type StreakTableRow,
  Strong,
  Tag,
  Text,
  Time,
} from '@fansite/design-system'
import { homeFirst } from '@fansite/design-system/score'

import type { CompetitionChoice } from './competition'
import type { MatchPage } from './match-pages'
import type { AllMatch, WinStreak } from './matches'

import { formatStaffDate, matchMoment } from './match-format'
import { matchPageKey } from './match-pages'
import { winStreaksCard } from './matchShortcuts'
import { imageCredit } from './MatchViews'

/** What the caption says the table holds, after "sinds 1990/91,", per choice. */
const captionWords: Record<CompetitionChoice, string> = {
  all: 'alle wedstrijden',
  cup: 'de beker',
  europe: 'Europa',
  league: 'de competitie',
  playoffs: 'de play-offs',
}

/** The line under the table that says which matches count, per choice. */
const countWords: Record<CompetitionChoice, string> = {
  all: 'Alle wedstrijden tellen, ook de beker en Europa.',
  cup: 'Alleen de beker telt.',
  europe: 'Alleen Europa telt.',
  league: 'Alleen de competitie telt.',
  playoffs: 'Alleen de play-offs tellen.',
}

/**
 * The card "Zegereeksen" of the theme page Historie (#2013): the longest series of wins in a
 * row of the choice with its nearest rival (see `winStreaksOf`), a row for each, the longest
 * first. A row has the number of wins, the days of the first and the last win as its header,
 * the label "Loopt nog" when the series still runs, the seasons in a grey line and a button,
 * closed, with the wins behind it. A line under the table says which matches count; a
 * shoot-out does not exist in the league, so that line names it for the other choices only.
 * When a win of the card came after a shoot-out, a line after it gives the words of "n.s.".
 * Without a series there is no card.
 */
export function WinStreaksCard({
  choice,
  matches,
  matchPages,
  now,
  since,
  streaks,
}: {
  choice: CompetitionChoice
  /** Our matches of every season, for the credit of the image. */
  matches: readonly AllMatch[]
  /** The pages of the matches of the series, by `matchPageKey`. */
  matchPages: ReadonlyMap<string, MatchPage>
  now: Date
  since: string
  streaks: readonly WinStreak[]
}) {
  if (streaks.length === 0) {
    return null
  }

  const shootOut = streaks.some((streak) => streak.matches.some(hasShootOut))

  return (
    <Card aria-labelledby={winStreaksCard.id} shareable={imageCredit(true, { since }, matches)}>
      <Heading anchor id={winStreaksCard.id} level={2}>
        {winStreaksCard.name}
      </Heading>
      <StreakTable
        caption={`De langste reeksen overwinningen van sc Heerenveen sinds ${since}, ${captionWords[choice]}`}
        columns={['Op rij', 'Wanneer']}
        rows={streaks.map((streak) => rowOf(streak, matchPages, now))}
      />
      <Text appearance="meta">
        {choice === 'league' ? countWords[choice] : `${countWords[choice]} Een zege na strafschoppen telt mee.`}
      </Text>
      {shootOut ? <Text appearance="meta">n.s. na strafschoppen</Text> : null}
    </Card>
  )
}

/** Whether a shoot-out decided the match, which then has both its numbers. */
const hasShootOut = ({ penaltiesAgainst, penaltiesFor }: AllMatch) => penaltiesFor !== null && penaltiesAgainst !== null

/**
 * A win of a series: the opponent and the score, the home club first, as a link to the page of
 * the match when it has one. A win after a shoot-out has it after the score, "1–1 (4–3 n.s.)",
 * as the clean sheets write it, so it doesn't read as a draw; a screen reader hears the words.
 * Under it in grey stand its day, its competition with the round, and whether we played at home
 * or away.
 */
function MatchLine({ href, match, now }: { href: string | undefined; match: AllMatch; now: Date }) {
  // Some names from Wikipedia end with an asterisk, which would read as a footnote. Word
  // joiners around the dash keep the score on one line: a narrow cell would break it there.
  const inClubOrder = (ours: null | number, theirs: null | number) => homeFirst(match.home, ours ?? 0, theirs ?? 0)
  const [first, second] = inClubOrder(match.goalsFor, match.goalsAgainst)
  const [firstPenalties, secondPenalties] = inClubOrder(match.penaltiesFor, match.penaltiesAgainst)
  const result = (
    <>
      {`${match.opponent.replace(/\s*\*$/u, '')} `}
      <Strong>{`${first}\u2060–\u2060${second}`}</Strong>
      {hasShootOut(match) ? (
        <>
          <Text aria-hidden="true" as="span">
            {` (${firstPenalties}\u2060–\u2060${secondPenalties}\u00a0n.s.)`}
          </Text>
          <Text as="span" className="hf-visually-hidden">
            {`, na strafschoppen ${firstPenalties} tegen ${secondPenalties}`}
          </Text>
        </>
      ) : null}
    </>
  )
  const { dateTime, time } = matchMoment(match, now)

  return (
    <>
      {href === undefined ? <Text as="span">{result}</Text> : <Link href={href}>{result}</Link>}
      <Text appearance="meta">
        <Time dateTime={dateTime}>{time}</Time>
        {` · ${match.competition}, ${lowerFirst(match.round)} · ${match.neutral ? 'neutraal terrein' : match.home ? 'thuis' : 'uit'}`}
      </Text>
    </>
  )
}

/** The row of a series. A series has two wins at least, so its first and last are there. */
function rowOf({ matches, running }: WinStreak, matchPages: ReadonlyMap<string, MatchPage>, now: Date) {
  const first = matches[0] as AllMatch
  const last = matches.at(-1) as AllMatch
  const header = `${dayOf(first)} tot ${dayOf(last)}`

  return {
    content: (
      <Disclosure
        appearance="plain"
        summary={
          <>
            {`De ${matches.length} wedstrijden`}
            <Text as="span" className="hf-visually-hidden">{` van ${header}`}</Text>
          </>
        }
      >
        <List as="ol" lines plain role="list">
          {matches.map((match) => (
            <List.Item key={`${match.matchDate} ${match.round}`}>
              <MatchLine href={matchPages.get(matchPageKey(match))?.href} match={match} now={now} />
            </List.Item>
          ))}
        </List>
      </Disclosure>
    ),
    figure: matches.length,
    header,
    ...(running ? { label: <Tag tone="open">Loopt nog</Tag> } : {}),
    meta: seasonsOf(first.season, last.season),
  } satisfies StreakTableRow
}

/** The day of a match in the short form with its year, such as `19 sep 2026`. */
const dayOf = ({ matchDate }: AllMatch) => formatStaffDate({ date: matchDate, precision: 'day' })

const lowerFirst = (text: string) => `${text.charAt(0).toLowerCase()}${text.slice(1)}`

/**
 * The seasons of a series as a sentence: "Seizoen 2026/27." for one, "Seizoenen 2002/03 en
 * 2003/04." for two after each other, and "Seizoenen 1997/98 tot 2000/01." with more between.
 */
export function seasonsOf(from: string, to: string) {
  if (from === to) {
    return `Seizoen ${from}.`
  }

  const year = Number(from.slice(0, 4)) + 1
  const next = `${year}/${String((year + 1) % 100).padStart(2, '0')}`

  return `Seizoenen ${from} ${to === next ? 'en' : 'tot'} ${to}.`
}
