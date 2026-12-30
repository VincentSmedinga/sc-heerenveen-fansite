import {
  findSquadCompleteness,
  listSeasonNumbers,
  listSeasonPlayers,
  listSquadPages,
  type PublicSeasonPlayer,
} from '@fansite/db/queries'

import { cacheForKey } from './cache'
import { getDatabase } from './database'
import { playerHref } from './player-address'
import { forgetWithPlayerPages } from './player-cache'
import { type NameParts, personNameParts } from './player-name'

/**
 * The squad of a season for the card Selectie on the page Spelers: every player of the season,
 * the chance that the list is the whole squad, the Wikipedia pages the list was read from, and
 * per player (by the name of the row) the how-manyth season it is, only where our lists prove
 * it (`listSeasonNumbers`). `completeness` is undefined for a season without players, which
 * the card reads as `onbekend`.
 */
export type SeasonSquad = {
  completeness: Awaited<ReturnType<typeof findSquadCompleteness>>
  pages: { readAt: Date; title: string }[]
  players: PublicSeasonPlayer[]
  seasonNumbers: ReadonlyMap<string, number>
}

/** A part of the card and its players, in the order of the list. */
export type SquadPart = {
  /** The heading of the part. Null for the one list of a season without positions. */
  label: null | string
  players: SquadPlayer[]
}

/**
 * A player as a line of the card: the shirt number, the country, the name in two parts and the
 * how-manyth season it is.
 */
export type SquadPlayer = NameParts & {
  /**
   * The code of two letters of the country (`NL`). Null: none, where others have one.
   * Undefined: nobody in the part has one.
   */
  country: null | string | undefined
  /** The page of the player (see `playerHref`): absent for a player who has none. */
  href?: string | undefined
  /** Tells the lines apart: the name of the source on the row, which is unique in a season. */
  key: string
  /** The line behind the name, such as `3e seizoen`: absent when we can't prove the number. */
  seasonLine?: string | undefined
  /** Null: no number, where others have one. Undefined: nobody in the part has a number. */
  shirtNumber: null | number | undefined
}

const labels = {
  aanvaller: 'Aanvallers',
  doelman: 'Doelmannen',
  middenvelder: 'Middenvelders',
  unknown: 'Positie onbekend',
  verdediger: 'Verdedigers',
} as const

/** The parts from the goal to the front, then the players without a position. */
const partOrder = ['doelman', 'verdediger', 'middenvelder', 'aanvaller', 'unknown'] as const

/**
 * How long the squad of a season is kept: the import reads it at most once an hour, and a
 * change of the editors shows within this time.
 */
export const squadKeptFor = 5 * 60 * 1000

async function loadSquad(season: string): Promise<SeasonSquad> {
  const { db } = getDatabase()
  const [completeness, pages, players, seasonNumbers] = await Promise.all([
    findSquadCompleteness(db, season),
    listSquadPages(db, season),
    listSeasonPlayers(db, season),
    listSeasonNumbers(db, season),
  ])

  return { completeness, pages, players, seasonNumbers }
}

const seasonSquads = cacheForKey(squadKeptFor, loadSquad)

// The card shows the shirt numbers, which Beheer writes.
forgetWithPlayerPages(seasonSquads.clear)

/** A season in which a person was in the squad, with the source of the row. */
export type PersonSeason = { personId: number; season: string; source: PublicSeasonPlayer['source'] }

/** What the rule of `shownPlayers` reads of the completeness of a season. */
export type SquadSources = Pick<NonNullable<SeasonSquad['completeness']>, 'bestSource' | 'level' | 'markedComplete'>

/**
 * The players on the card: those of the season, by the rule of `shownPlayers`. The page lists
 * the players it leaves out under "Alle spelers" in every case.
 */
export function cardPlayers(squad: SeasonSquad): PublicSeasonPlayer[] {
  return shownPlayers(squad.players, squad.completeness)
}

/**
 * The sentence under the heading of the card: what we know of the season and how sure we are
 * that the list is the whole squad, without a percentage. A season without a row is a season
 * without players. A season that is over (`over`, such as "2025/26") is named; the current one
 * is "dit seizoen".
 */
export function completenessSentence(
  completeness: SeasonSquad['completeness'],
  playerCount?: number,
  over?: string,
): string {
  const season = over ?? 'dit seizoen'

  if (completeness === undefined || completeness.level === 'onbekend') {
    return `Van ${season} kennen we de selectie niet.`
  }

  const known = `We kennen ${playerCount ?? completeness.playerCount} spelers van ${season}`

  // The editors know it, whatever the source: say that they say so (#1675). A mark with a
  // scorer who is missing has a lower level, and then the sentence is as without it.
  if (isCompleteByEditors(completeness)) {
    return `${known}. Volgens de redactie is de selectie compleet.`
  }

  // The list of the records is our own and the weakest: say where it comes from.
  if (completeness.bestSource === 'wedstrijdgegevens') {
    return `${known}, uit de wedstrijdgegevens. Wie niet speelde, ontbreekt waarschijnlijk.`
  }

  // The list of the matches and the editors: who scored and who the editors added.
  if (completeness.bestSource === 'doelpunten' || completeness.bestSource === 'redactie') {
    return `${known}: wie scoorde of door de redactie is toegevoegd. De selectie is niet compleet.`
  }

  switch (completeness.level) {
    case 'bijna':
      return `${known}. Er ontbreken waarschijnlijk een paar.`
    case 'compleet':
      return `${known}. Waarschijnlijk staat iedereen uit de selectie erbij.`
    case 'deels':
      return completeness.bestSource === 'statistieken'
        ? `${known}: wie speelde. Wie op de bank bleef, ontbreekt waarschijnlijk.`
        : `${known}. Dat zijn waarschijnlijk niet alle spelers.`
    case 'weinig':
      return `${known}, vooral wie scoorde of overkwam. De selectie is verre van compleet.`
  }
}

/**
 * The squad of one season. The cache keeps an entry for every season it is asked for, so the
 * caller asks for a season of `getMatchSeasons` only: a visitor can make up any address.
 */
export function getSeasonSquad(season: string): Promise<SeasonSquad> {
  return seasonSquads(season)
}

/** Whether the title is one of the English Wikipedia: `2018–19 SC Heerenveen season`. */
export function isEnglishPage(title: string) {
  return title.endsWith(' SC Heerenveen season')
}

/** The lines of these players, in the order they come in. */
export function linesOf(players: PublicSeasonPlayer[], seasonNumbers: SeasonSquad['seasonNumbers']): SquadPlayer[] {
  const numbered = players.some((player) => player.shirtNumber !== null)
  const flagged = players.some((player) => player.country !== null)

  return players.map((player) => {
    const href = playerHref(player.personSlug)
    const number = seasonNumbers.get(player.sourceName)

    return {
      country: flagged ? player.country : undefined,
      ...(href === undefined ? {} : { href }),
      key: player.sourceName,
      ...(number === undefined ? {} : { seasonLine: `${number}e seizoen` }),
      shirtNumber: numbered ? player.shirtNumber : undefined,
      ...(personNameParts(player) ?? { givenName: player.name, surname: '' }),
    }
  })
}

/**
 * The players of a season that the card Selectie and the cards on Selecties count (#1954):
 * all of them, except the players from our records when a better source has the season (#935).
 * The records are the last source, so their players count only when nothing better is there. A
 * squad that is complete by the mark of the editors (#1675) leaves nobody out.
 */
export function shownPlayers<T extends { source: PublicSeasonPlayer['source'] }>(
  players: T[],
  completeness: SquadSources | undefined,
): T[] {
  return completeness?.bestSource === 'wedstrijdgegevens' || isCompleteByEditors(completeness)
    ? players
    : players.filter((player) => player.source !== 'wedstrijdgegevens')
}

/** Whether the card has a list: a season whose squad we don't know shows the sentence alone. */
export function showsPlayers(squad: SeasonSquad) {
  return cardPlayers(squad).length > 0 && squad.completeness !== undefined && squad.completeness.level !== 'onbekend'
}

/**
 * The name of a Wikipedia page of the squad as the credit shows it: the page of the English
 * Wikipedia says so. When a season has more than one page of the Dutch Wikipedia, each shows
 * its title, so the links can be told apart.
 */
export function squadPageName(title: string, season: string, dutchPages: number) {
  if (isEnglishPage(title)) {
    return `Selectie ${season} (Engelse Wikipedia)`
  }

  return dutchPages > 1 ? title : `Selectie ${season}`
}

/**
 * The players in the parts of the card. A part without players is left out, and so are the
 * headings when nobody in the season has a position (the tables of 1990/91 to 2005/06): the
 * card then has one list. Players without a position, among others who have one, are the last
 * part. The query already put the players in order, which each part keeps.
 */
export function squadParts(
  players: PublicSeasonPlayer[],
  seasonNumbers: SeasonSquad['seasonNumbers'] = new Map(),
): SquadPart[] {
  if (players.every((player) => player.position === null)) {
    return players.length === 0 ? [] : [{ label: null, players: linesOf(players, seasonNumbers) }]
  }

  return partOrder.flatMap((part) => {
    const inPart = players.filter((player) => (player.position ?? 'unknown') === part)

    return inPart.length === 0 ? [] : [{ label: labels[part], players: linesOf(inPart, seasonNumbers) }]
  })
}

/**
 * The persons of each season that the cards on Selecties count, each once, by the rule of
 * `shownPlayers`: `rows` are the seasons of each person with the source of the row
 * (`getPersonSeasonSources`), `completeness` the completeness of each season
 * (`getSquadCompleteness`). A season of which the rule leaves nobody is left out.
 */
export function squadPersonsOf(
  rows: readonly PersonSeason[],
  completeness: ReadonlyMap<string, SquadSources>,
): Map<string, number[]> {
  const bySeason = new Map<string, PersonSeason[]>()

  for (const row of rows) {
    bySeason.set(row.season, [...(bySeason.get(row.season) ?? []), row])
  }

  return new Map(
    [...bySeason].flatMap(([season, list]) => {
      const persons = [...new Set(shownPlayers(list, completeness.get(season)).map(({ personId }) => personId))]

      return persons.length === 0 ? [] : [[season, persons] as const]
    }),
  )
}

/** Whether the mark of the editors counts: the squad is marked and the level is `compleet`. */
function isCompleteByEditors(completeness: SquadSources | undefined) {
  return completeness?.markedComplete === true && completeness.level === 'compleet'
}
