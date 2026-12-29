import type { PublicStandingsRow } from '@fansite/db/queries'
import type { ReactNode } from 'react'

import {
  Card,
  CardLink,
  DataTable,
  type DataTableRow,
  DescriptionList,
  dotted,
  Heading,
  List,
  MarkRow,
  MatchHeader,
  type MatchHeaderFact,
  NewsItem,
  PlayerList,
  type PlayerListItem,
  PlayerName,
  SplitBar,
  tableColumns,
  tableLegend,
  Text,
} from '@fansite/design-system'
import { formatNumber } from '@fansite/design-system/number'

import type { ClubHeadline } from './opponents'

import { formatTableDay } from './match-format'
import { type MatchPage, matchPageKey } from './match-pages'
import { letterOf } from './match-result'
import { matchSearchPath } from './match-search'
import { markOf } from './MatchViews'
import { dateTimeOf, formatNewsTime } from './news'
import { clubScorersAddress, opponentsPath } from './opponents'
import { type HeadToHead } from './preview-head-to-head'
import { type PreviewScorer, type PreviewScorers } from './preview-scorers'
import { type ClubForm, standingRoundOf, standingSentenceOf, type StandingSliceItem } from './preview-standing'
import { ShortMatchLines } from './ShortMatchLines'
import { amountOf, restSentence } from './top-places'
import { meetingScoreOf } from './upcoming-match'

// The parts of the page of the Voorbeschouwing, a scheduled match: the header and the cards
// Stand, Vorm, Oude bekenden, Onderling, Onze schutters and Nieuws. They take plain data, so
// the page and its tests share them.

/** The id of the card Nieuws. */
const newsId = 'nieuws'

/** The id of the card Stand. */
const standingId = 'stand'

/** The id of the card Vorm. */
const formId = 'vorm'

/** The name of our own club in the table. */
const ourClub = 'sc Heerenveen'

/** The id of the card Onderling. */
const headToHeadId = 'onderling'

/** The id of the card Oude bekenden. */
const acquaintancesId = 'oude-bekenden'

/** The id of the card Onze schutters. */
const scorersId = 'onze-schutters'

/** The words for how many matches the row "De laatste ... daar" shows, from one to five. */
const countWords = ['', '', 'twee', 'drie', 'vier', 'vijf']

/** A goal difference with its sign, as a table shows it: `+8`, `−3` and `0`. */
const signed = (difference: number) =>
  difference > 0 ? `+${difference}` : difference < 0 ? `−${Math.abs(difference)}` : '0'

/**
 * The card "Oude bekenden": who in the squad of `club` was with us before, as a list, also
 * for one player (#2586). Without such a player there is no card.
 */
export function PreviewAcquaintancesCard({
  club,
  players,
}: {
  club: string
  players: readonly PlayerListItem[] | undefined
}): null | ReactNode {
  if (players === undefined || players.length === 0) {
    return null
  }

  return (
    <Card aria-labelledby={acquaintancesId}>
      <Heading id={acquaintancesId} level={2}>
        Oude bekenden
      </Heading>
      <Text appearance="meta">{`Nu in de selectie van ${club}, eerder bij ons.`}</Text>
      <PlayerList order="given-first" players={players} />
      <Text appearance="meta">
        Wie in onze eerste selectie zat of voor ons speelde. Doelpunten in alle competities, zonder eigen doelpunten.
      </Text>
    </Card>
  )
}

/**
 * The card "Vorm": for each club a line of its own, under each other, with the last five league
 * results, the oldest first, and what they add up to. A club without a result has no line, and
 * with no line at all there is no card.
 */
export function PreviewFormCard({ forms }: { forms: readonly ClubForm[] }): null | ReactNode {
  if (forms.length === 0) {
    return null
  }

  return (
    <Card aria-labelledby={formId}>
      <Heading id={formId} level={2}>
        Vorm
      </Heading>
      <Text appearance="meta">De laatste vijf in de competitie, de oudste eerst</Text>
      <List role="list">
        {forms.map((form) => (
          <List.Item key={form.club}>
            <MarkRow marks={form.marks.map((result) => markOf[result])} title={form.club} />
            <Text appearance="meta">
              {dotted(
                `${form.points} ${form.points === 1 ? 'punt' : 'punten'} · doelpunten ${form.goalsFor}–${form.goalsAgainst}`,
              )}
            </Text>
          </List.Item>
        ))}
      </List>
    </Card>
  )
}

/**
 * The header of the page, in a white card: the title for a screen reader (the `h1`, visually
 * hidden since the clubs are what the eye sees), the clubs with dashes in place of a result,
 * and the facts: the competition and the round, the day with the kick-off, and the stadium.
 */
export function PreviewHeader({
  facts,
  home,
  meta,
  opponent,
  opponentHref,
  pill = 'Voorbeschouwing',
  title,
}: {
  /** The facts under the clubs, for a page without a line above them. */
  facts?: MatchHeaderFact[]
  home: boolean
  /** The line above the clubs, with the day and the competition. */
  meta?: ReactNode
  opponent: string
  /** The page of the club of the opponent, when it has one. */
  opponentHref?: string | undefined
  /** The words in the pill: "Voorbeschouwing", or "Uitslag onbekend" without a result. */
  pill?: string
  title: string
}) {
  return (
    <Card aria-labelledby="titel">
      <Heading className="hf-visually-hidden" id="titel" level={1}>
        {title}
      </Heading>
      <MatchHeader
        {...(facts === undefined ? {} : { facts })}
        {...(meta === undefined ? {} : { meta })}
        goalsAgainst={0}
        goalsFor={0}
        home={home}
        opponent={opponent}
        opponentHref={opponentHref}
        phase="upcoming"
        pill={pill}
      />
    </Card>
  )
}

/**
 * The card "Onderling in <plaats>": how the matches against the club went on the side where the
 * match to come is played, the last five of them as a row of marks, oldest first, and as
 * `ShortMatch` shows them, newest first, the last win and the
 * biggest win, and the links to the matches and to the club. `place` is the place of the
 * ground of the opponent (the stadium of the match), and without it the card says "bij <club>".
 * A club we have not played on that side gives no card.
 */
export function PreviewHeadToHeadCard({
  headToHead,
  home,
  name,
  pages,
  place,
  slug,
}: {
  headToHead: HeadToHead | undefined
  home: boolean
  name: string
  /** The pages of the matches that have one (see `getMatchPages`): the lines link to them. */
  pages?: ReadonlyMap<string, MatchPage> | undefined
  place: string | undefined
  slug: string
}): null | ReactNode {
  if (headToHead === undefined) {
    return null
  }

  const { biggestWin, last, lastWin, since, tally } = headToHead
  const where = home ? 'in Heerenveen' : place === undefined ? `bij ${name}` : `in ${place}`
  const score = (meeting: NonNullable<typeof lastWin>) => {
    const [first, second] = meetingScoreOf(meeting, meeting.home)

    return `${formatTableDay(meeting.matchDate)}, ${first}–${second}`
  }
  const facts = [
    ...(lastWin === undefined ? [] : [{ term: 'Laatste zege daar', text: score(lastWin) }]),
    ...(biggestWin === undefined ? [] : [{ term: 'Grootste zege daar', text: score(biggestWin) }]),
  ]

  return (
    <Card aria-labelledby={headToHeadId}>
      <Heading id={headToHeadId} level={2}>
        {`Onderling ${where}`}
      </Heading>
      <Heading appearance={3} level={3}>
        {`${tally.played} keer ${home ? `thuis tegen ${name}` : where} sinds ${since}`}
      </Heading>
      <SplitBar
        numbers
        parts={[
          { count: tally.won, tone: 'positive' },
          { count: tally.drawn, tone: 'neutral' },
          { count: tally.lost, tone: 'negative' },
        ]}
      />
      <Text>
        {dotted(
          `${tally.won} gewonnen · ${tally.drawn} gelijk · ${tally.lost} verloren · doelpunten ${tally.goalsFor}–${tally.goalsAgainst}`,
        )}
      </Text>
      {/* Oldest first, like Vorm; the list below is newest first. */}
      <MarkRow
        marks={last.toReversed().map((meeting) => markOf[letterOf(meeting)])}
        title={last.length === 1 ? 'De laatste daar' : `De laatste ${countWords[last.length]} daar`}
      />
      {/* The two facts under the list stand apart from it, with the large step of space. */}
      <List
        aria-label="De laatste wedstrijden daar, de nieuwste eerst"
        className={facts.length > 0 ? 'hf-space-end-l' : undefined}
        lines
        role="list"
      >
        {last.map((meeting) => (
          <List.Item key={meeting.id}>
            <ShortMatchLines
              details={[]}
              href={pages?.get(matchPageKey(meeting))?.href}
              match={meeting}
              withoutReport={pages?.get(matchPageKey(meeting))?.withoutReport === true}
            />
          </List.Item>
        ))}
      </List>
      {facts.length > 0 && (
        <DescriptionList>
          {facts.map(({ term, text }) => (
            <DescriptionList.Item key={term} term={term}>
              <Text>{text}</Text>
            </DescriptionList.Item>
          ))}
        </DescriptionList>
      )}
      <CardLink href={`${matchSearchPath}?tegen=${encodeURIComponent(slug)}&waar=${home ? 'thuis' : 'uit'}`}>
        {tally.played === 1 ? `De wedstrijd ${where}` : `Alle ${tally.played} wedstrijden ${where}`}
      </CardLink>
      <CardLink href={`${opponentsPath}/${slug}`}>{`Alles over ${name}`}</CardLink>
    </Card>
  )
}

/**
 * The card "Nieuws over <club>": the newest headlines that name the club, as `NewsItem` shows
 * them everywhere, and the link to the news about it. Without a headline there is no card and
 * no sentence.
 */
export function PreviewNewsCard({
  headlines,
  name,
  now,
}: {
  headlines: readonly ClubHeadline[]
  name: string
  now: Date
}): null | ReactNode {
  if (headlines.length === 0) {
    return null
  }

  return (
    <Card aria-labelledby={newsId}>
      <Heading id={newsId} level={2}>
        {`Nieuws over ${name}`}
      </Heading>
      <List role="list">
        {headlines.map((item, index) => (
          <List.Item key={index}>
            <NewsItem
              dateTime={dateTimeOf(item.publishedAt)}
              headline={item.title}
              href={item.url}
              paywalled={item.paywalled}
              source={item.sourceName}
              time={formatNewsTime(item.publishedAt, now)}
            />
          </List.Item>
        ))}
      </List>
      <CardLink href={`/nieuws/zoeken?q=${encodeURIComponent(name)}`}>{`Meer nieuws over ${name}`}</CardLink>
    </Card>
  )
}

/**
 * The card "Onze schutters in <plaats>": who of ours scored on the side where the match to come
 * is played. First the scorers who are in the squad now, in a soft box of their own, then the
 * top five who scored most, with a sentence for a group on the edge that is too large. `place`
 * is the place of the ground of the opponent, and without it the card says "bij <club>", as the
 * card Onderling does. Without a goal of ours on that side there is no card.
 * The card ends with a link to every scorer against the club, when that page shows more.
 */
export function PreviewScorersCard({
  home,
  name,
  place,
  scorers,
  slug,
}: {
  home: boolean
  name: string
  place: string | undefined
  scorers: PreviewScorers | undefined
  /** The address part of the club, for the link to all its scorers. */
  slug: string
}): null | ReactNode {
  if (scorers === undefined) {
    return null
  }

  const where = home ? 'in Heerenveen' : place === undefined ? `bij ${name}` : `in ${place}`
  const squadId = `${scorersId}-selectie`
  const { left, shown } = scorers.mostOften

  return (
    <Card aria-labelledby={scorersId}>
      <Heading id={scorersId} level={2}>
        {`Onze schutters ${where}`}
      </Heading>
      {scorers.squad.length > 0 && (
        <Card aria-labelledby={squadId} surface="soft">
          <Heading id={squadId} level={3}>
            Uit de selectie van nu
          </Heading>
          <ScorersTable caption={`Spelers uit de selectie van nu die scoorden ${where}`} scorers={scorers.squad} />
        </Card>
      )}
      <Heading level={3}>Het vaakst</Heading>
      {shown.length === 0 ? null : (
        <ScorersTable caption={`De spelers die ${where} het vaakst scoorden`} scorers={shown} />
      )}
      {left[0] === undefined ? null : (
        <Text>
          {restSentence({
            after: shown.length > 0,
            amount: amountOf(left[0].goals, 'doelpunt', 'doelpunten'),
            count: left.length,
          })}
        </Text>
      )}
      {scorers.more && (
        <CardLink href={clubScorersAddress(slug)}>
          {scorers.total === 1
            ? `Naar de doelpuntenmakers tegen ${name}`
            : `Alle ${formatNumber(scorers.total)} doelpuntenmakers tegen ${name}`}
        </CardLink>
      )}
    </Card>
  )
}

/**
 * The card "Stand": the stretch of the league table from one club to the other with both
 * clubs marked, the sentence about the gap between them, and the link to the whole table.
 * Without a stretch (a club that is not in the table) there is no card and no sentence.
 */
export function PreviewStandingCard({
  opponent,
  slice,
  standings,
}: {
  opponent: string
  slice: readonly StandingSliceItem[] | undefined
  standings: readonly PublicStandingsRow[]
}): null | ReactNode {
  const sentence = standingSentenceOf(standings, opponent)

  if (slice === undefined || sentence === undefined) {
    return null
  }

  const round = `Na speelronde ${standingRoundOf(standings)}`
  const rows = slice.map((item): DataTableRow => {
    if (item.kind === 'gap') {
      const text = `${item.hidden} clubs ertussen`

      return { cells: [], display: text, gap: true, header: text }
    }

    const { row } = item

    return {
      cells: [row.played, signed(row.goalDifference), row.points],
      header: row.club,
      highlight: item.marked,
      ...(item.marked && { note: row.club === ourClub ? 'onze club' : 'de tegenstander' }),
      position: row.position,
    }
  })

  return (
    <Card aria-labelledby={standingId}>
      <Heading id={standingId} level={2}>
        Stand
      </Heading>
      <Text appearance="meta">{round}</Text>
      <DataTable
        caption={`Stand, ${round.toLowerCase()}`}
        columns={['Club', tableColumns.played, tableColumns.goalDifference, { ...tableColumns.points, key: true }]}
        legend={tableLegend([tableColumns.played, tableColumns.goalDifference, tableColumns.points])}
        rows={rows}
        // A stretch of the league table is in the order of the places, so it does not sort.
        sortable={false}
      />
      <Text>{sentence}</Text>
      <CardLink href="/wedstrijden#stand">De hele stand</CardLink>
    </Card>
  )
}

/** The table of scorers: the player, the year of the last goal and the goals. */
function ScorersTable({ caption, scorers }: { caption: string; scorers: readonly PreviewScorer[] }) {
  return (
    <>
      <DataTable
        caption={caption}
        columns={['Speler', 'Laatst', tableColumns.goals]}
        // The scorers are a ranking, with the most goals first, so the table does not sort.
        legend={tableLegend([tableColumns.goals])}
        rows={scorers.map((scorer): DataTableRow => ({
          // The year is text, as a number would get a point between the thousands.
          cells: [String(scorer.last), scorer.goals],
          display: <PlayerName givenName={scorer.givenName} href={scorer.href} surname={scorer.surname} />,
          header: scorer.name,
        }))}
        sortable={false}
      />
    </>
  )
}
