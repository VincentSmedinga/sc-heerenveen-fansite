// Stores the cards of our players in the matches without a record (#2729, #2731), from the
// pages of the seasons 2008/09 to 2013/14 in `match_unrecorded_cards`: the Dutch Wikipedia,
// and the English one for 2009/10 (`cardPageOfSeason`). A match whose record counts for our
// players has its cards in `match_cards`, and keeps none here. The rows of a match are what its
// page says now: a second run changes nothing, and a card that Wikipedia takes away or changes
// follows. A match that the page does not name this run, or whose cell cannot be read, keeps
// its rows.
import type { Database } from '@fansite/db/client'
import type { MatchUnrecordedCard, NewMatchUnrecordedCard } from '@fansite/db/schema'

import { countsForPlayers } from '@fansite/db/counted-records'
import { readSpelledPersons } from '@fansite/db/person-spellings'
import { matches, matchUnrecordedCards, players } from '@fansite/db/schema'
import { cardPageOfSeason } from '@fansite/db/season'
import { readNamedPlayers } from '@fansite/db/shown-name'
import { and, asc, eq, inArray } from 'drizzle-orm'

import type { Fetcher } from './fetcher.ts'
import type { CardRow } from './read-season-cards.ts'

import { englishWikipediaOrigin, wikipediaOrigin } from './import-matches.ts'
import { playerLinker } from './link-players.ts'
import { clubFinder } from './old-site-clubs.ts'
import { fetchCrossTables } from './old-site-cross-tables.ts'
import { footballBoxPages, readBoxCards } from './read-football-box.ts'
import { readSeasonCards } from './read-season-cards.ts'

/**
 * Rows of a page that repeat the row of another match, so their cards are not read. The page
 * of 2010/11 repeats 12 December (FC Twente) on 18 December (De Graafschap): its own total of
 * yellow cards is right only without that row.
 */
const repeatedRows = [{ competition: 'Eredivisie', day: 18, month: 12, season: '2010/11' }]

const isRepeated = (season: string, row: CardRow) =>
  repeatedRows.some(
    (one) =>
      one.season === season && one.competition === row.competition && one.day === row.day && one.month === row.month,
  )

type NewRow = Omit<NewMatchUnrecordedCard, 'createdAt' | 'matchId'>

const sameRow = (stored: MatchUnrecordedCard, read: NewRow) =>
  stored.ours === read.ours &&
  stored.name === read.name &&
  stored.personId === read.personId &&
  stored.kind === read.kind &&
  stored.minute === read.minute &&
  stored.stoppageMinutes === read.stoppageMinutes

/** Reads the page of the season and makes the cards of its matches what it says. */
export async function importSeasonCards(
  db: Database,
  fetcher: Fetcher,
  season: string,
  {
    englishOrigin = englishWikipediaOrigin,
    origin = wikipediaOrigin,
    pause,
  }: { englishOrigin?: string; origin?: string; pause?: number } = {},
  now = new Date(),
): Promise<string[]> {
  const source = cardPageOfSeason(season)

  if (source === undefined) {
    return []
  }

  // The page with blocks is the one the matches of the season come from.
  const boxes = footballBoxPages(season).find(
    (page) => page.language === source.language && page.title === source.title,
  )

  const [fetched] = await fetchCrossTables(
    fetcher,
    source.language === 'en' ? englishOrigin : origin,
    [{ competition: 'Eredivisie', season, title: source.title }],
    pause,
  )

  if (fetched?.kind !== 'page') {
    return [`Cards ${season}: not read from Wikipedia, ${fetched?.kind === 'none' ? fetched.reason : 'no page'}`]
  }

  const read =
    source.language === 'en' && boxes !== undefined ? readBoxCards(fetched.text, boxes) : readSeasonCards(fetched.text)

  if (read.kind === 'none') {
    return [`Cards ${season}: not read from Wikipedia, ${read.reason}`]
  }

  const lines = read.problems.map((problem) => `Cards ${season}: ${problem}`)
  const played = await db
    .select()
    .from(matches)
    .where(and(eq(matches.season, season), eq(matches.status, 'played')))
  const ids = played.map((match) => match.id)
  const stored =
    ids.length === 0
      ? []
      : await db
          .select()
          .from(matchUnrecordedCards)
          .where(inArray(matchUnrecordedCards.matchId, ids))
          .orderBy(asc(matchUnrecordedCards.id))
  const recorded = new Set(
    (
      await db
        .select({ id: matches.id })
        .from(matches)
        .where(and(eq(matches.season, season), countsForPlayers()))
    ).map((row) => row.id),
  )

  // A page that lost every card looks like an edit of the whole page: keep what there is.
  if (stored.length > 0 && read.rows.every((row) => row.cards.length === 0)) {
    return [...lines, `Cards ${season}: warning, the page has no card any more, so the cards we have stay.`]
  }

  const findClub = await clubFinder(db)
  const squad = await readNamedPlayers(db, eq(players.season, season))
  const link = playerLinker(squad, await readSpelledPersons(db))
  const unmatched: string[] = []
  let written = 0

  // A match of the centenary book keeps what is beside it: the step reads the minutes from it,
  // and taking the book out again needs it.
  const ofTheBook = new Set(played.filter((match) => match.dataSource === 'jubileumboek').map((match) => match.id))
  const gone = stored.filter((row) => recorded.has(row.matchId) && !ofTheBook.has(row.matchId))

  if (gone.length > 0) {
    await db.delete(matchUnrecordedCards).where(
      inArray(
        matchUnrecordedCards.id,
        gone.map((row) => row.id),
      ),
    )
  }

  for (const row of read.rows) {
    const label = `${row.day}-${row.month} against ${row.opponent}`
    const club = findClub([row.opponentPage ?? '', row.opponent].filter((name) => name !== ''))
    const ofSide = played.filter((match) => match.competition === row.competition && match.home === row.home)
    const onDay = (match: (typeof ofSide)[number]) => match.matchDate.slice(5) === `${pad(row.month)}-${pad(row.day)}`
    const againstClub = ofSide.filter((match) => match.clubId === club?.id)
    // The date of a page is wrong now and then, so it only picks between two matches against
    // the same club, and finds the match when the page writes a name we don't know.
    const found =
      againstClub.length === 0 ? ofSide.filter(onDay) : againstClub.length > 1 ? againstClub.filter(onDay) : againstClub
    const [match] = found

    if (found.length !== 1 || match === undefined) {
      if (row.cards.length > 0 || row.problem !== null) {
        lines.push(`Cards ${season}: ${label} is no single match we have, so its cards are left out`)
      }
      continue
    }
    if (recorded.has(match.id) || ofTheBook.has(match.id)) {
      continue
    }
    if (row.problem !== null) {
      lines.push(`Cards ${season}: ${label} left as it is, ${row.problem}`)
      continue
    }

    const cards = isRepeated(season, row) ? [] : row.cards
    const rows: NewRow[] = cards.map((card) => {
      const playerId = link({
        ours: true,
        ownGoal: false,
        personId: null,
        player: card.name,
        playerPage: card.playerPage,
      })
      const personId = squad.find((player) => player.id === playerId)?.personId ?? null

      if (personId === null) {
        unmatched.push(`${card.name} (${label})`)
      }

      return {
        kind: card.kind,
        minute: card.minute,
        name: card.name,
        ours: true,
        personId,
        stoppageMinutes: card.stoppageMinutes,
      }
    })
    const before = stored.filter((one) => one.matchId === match.id)

    if (before.length === rows.length && before.every((one, index) => sameRow(one, rows[index]!))) {
      continue
    }

    // In one transaction, so a match never stands without its cards when storing them fails.
    await db.transaction(async (tx) => {
      await tx.delete(matchUnrecordedCards).where(eq(matchUnrecordedCards.matchId, match.id))

      if (rows.length > 0) {
        await tx.insert(matchUnrecordedCards).values(rows.map((one) => ({ ...one, createdAt: now, matchId: match.id })))
      }
    })

    written += rows.length
  }

  if (unmatched.length > 0) {
    lines.push(
      `Cards ${season}: ${unmatched.length} ${unmatched.length === 1 ? 'card' : 'cards'} without a player: ${[...new Set(unmatched)].join(', ')}`,
    )
  }
  if (written > 0 || gone.length > 0) {
    lines.unshift(`Cards ${season}: ${written} stored, ${gone.length} removed for a record.`)
  }

  return lines
}

const pad = (value: number) => String(value).padStart(2, '0')
