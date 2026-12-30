import { seasonOf } from '@fansite/db/season'
import {
  Card,
  DescriptionList,
  Disclosure,
  DotLine,
  Heading,
  Link,
  List,
  ShortMatch,
  SignLegend,
  StreakTable,
  type StreakTableRow,
  Tag,
  Text,
  Time,
} from '@fansite/design-system'

import type { CompetitionChoice } from './competition'
import type { MatchPage } from './match-pages'
import type { AllMatch, RecordStreak, WinStreak } from './matches'

import { DataLine } from './DataLine'
import { formatStaffDate, matchMoment } from './match-format'
import { matchPageKey } from './match-pages'
import { extremesCard, recordStreaksCard } from './matchShortcuts'
import { imageCredit } from './MatchViews'
import { seasonThemePath } from './season-page'
import { seasonAddress } from './seasons'
import { shortMatchProps } from './short-match-props'
import { signs } from './signs'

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
 * The card "Reeksen" of the theme page Records (#2702): first the longest run of the choice
 * without a loss and without a win, its number of matches as a figure with the seasons it ran
 * over, each a link to the
 * Uitschieters of that season on Verloop. Under them the longest series of wins in a row with
 * its nearest rival (see `winStreaksOf`), a row for each, the longest first. A row has the
 * number of wins, the days of the first and the last win as its header, the label "Loopt nog"
 * when the series still runs, the seasons in a grey line and a button, closed, with the wins
 * behind it. A line under the table says which matches count; a shoot-out does not exist in
 * the league, so that line names it for the other choices only. When a win of the card came
 * after a shoot-out, a line after it gives the words of "n.s.". Without two wins in a row
 * there are only the two runs, and without a run either there is no card.
 */
export function RecordStreaksCard({
  choice,
  matches,
  matchPages,
  now,
  since,
  streaks,
  unbeaten,
  winless,
}: {
  choice: CompetitionChoice
  /** Our matches of every season, for the credit of the image. */
  matches: readonly AllMatch[]
  /** The pages of the matches of the series, by `matchPageKey`. */
  matchPages: ReadonlyMap<string, MatchPage>
  now: Date
  since: string
  streaks: readonly WinStreak[]
  unbeaten: RecordStreak | undefined
  winless: RecordStreak | undefined
}) {
  const runs = [
    { name: 'Langste reeks zonder nederlaag', streak: unbeaten },
    { name: 'Langste reeks zonder zege', streak: winless },
  ].flatMap(({ name, streak }) => (streak === undefined ? [] : [{ name, streak }]))

  if (runs.length === 0 && streaks.length === 0) {
    return null
  }

  const shootOut = streaks.some((streak) => streak.matches.some(hasShootOut))
  const extraTime = streaks.some((streak) => streak.matches.some((match) => match.extraTime && !hasShootOut(match)))
  const current = seasonOf(now)
  /** The season of a run as a link to the Uitschieters of that season. */
  const seasonLink = (season: string) => (
    <Link href={`${seasonAddress(seasonThemePath, season, current)}#${extremesCard.id}`}>
      <Text as="span" className="hf-visually-hidden">
        Uitschieters van{' '}
      </Text>
      {season}
    </Link>
  )

  return (
    <Card aria-labelledby={recordStreaksCard.id} shareable={imageCredit(true, { since }, matches)}>
      <Heading anchor id={recordStreaksCard.id} level={2}>
        {recordStreaksCard.name}
      </Heading>
      <DescriptionList stacked>
        {runs.map(({ name, streak }) => (
          <DescriptionList.Record
            figure={String(streak.length)}
            holders={[
              {
                key: streak.seasons.from,
                name: (
                  <>
                    {seasonLink(streak.seasons.from)}
                    {streak.seasons.from !== streak.seasons.to && (
                      <>
                        {' tot '}
                        {seasonLink(streak.seasons.to)}
                      </>
                    )}
                  </>
                ),
              },
            ]}
            key={name}
            term={name}
            word={streak.length === 1 ? 'wedstrijd' : 'wedstrijden'}
          />
        ))}
        {streaks.length === 0 ? null : (
          <DescriptionList.Item term="Langste reeksen zeges">
            <StreakTable
              caption={`De langste reeksen zeges van sc Heerenveen sinds ${since}, ${captionWords[choice]}`}
              columns={['Zeges op rij', 'Wanneer']}
              rows={streaks.map((streak) => rowOf(streak, matchPages, now))}
            />
          </DescriptionList.Item>
        )}
      </DescriptionList>
      {streaks.length === 0 ? null : (
        <>
          <SignLegend
            items={[extraTime && signs.extraTime, shootOut && signs.shootOut].filter((item) => item !== false)}
          />
          <DataLine
            missing={[countWords[choice], choice === 'league' ? undefined : 'Een zege na strafschoppen telt mee.']}
          />
        </>
      )}
    </Card>
  )
}

/** Whether a shoot-out decided the match, which then has both its numbers. */
const hasShootOut = ({ penaltiesAgainst, penaltiesFor }: AllMatch) => penaltiesFor !== null && penaltiesAgainst !== null

/**
 * A win of a series as a `ShortMatch`, a link to the page of the match when it has one. Under
 * it in grey stand its day and its competition with the round.
 */
function MatchLine({ href, match, now }: { href: string | undefined; match: AllMatch; now: Date }) {
  const { dateTime, time } = matchMoment(match, now)

  return (
    <>
      <ShortMatch {...shortMatchProps(match)} href={href} />
      <Text appearance="meta">
        <DotLine
          parts={[
            <Time dateTime={dateTime} key="day">
              {time}
            </Time>,
            `${match.competition}, ${lowerFirst(match.round)}`,
          ]}
        />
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
