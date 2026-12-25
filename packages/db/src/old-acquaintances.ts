// The players of a club's squad who were with us before, for the card "Oude bekenden" of the
// Voorbeschouwing (#2586). Only the person ties the two squads: a name is never compared.
import { and, asc, eq, lte, notExists, sql } from 'drizzle-orm'
import { alias, QueryBuilder } from 'drizzle-orm/mysql-core'

import type { Database } from './client.ts'

import { clubs, clubSquadPlayers, persons, players } from './schema.ts'
import { tookPart } from './took-part.ts'

/**
 * One row for each season up to `season` (such as `2026/27`) in which a person of the squad of
 * a club took part with us (see `tookPart`). Someone who is in our own squad of `season` is
 * left out. `readAt` is when the importer last saw him in the article of the club, and
 * `clubPage` the title of that article on the Dutch Wikipedia.
 */
export function listOldAcquaintanceRows(db: Database, clubSlug: string, season: string) {
  const ours = alias(players, 'our_squad_row')
  const inOurSquad = new QueryBuilder()
    .select({ one: sql`1` })
    .from(ours)
    .where(and(eq(ours.personId, persons.id), eq(ours.season, season), eq(ours.inSquad, true)))

  return db
    .select({
      clubPage: clubs.wikipediaPage,
      person: persons,
      readAt: clubSquadPlayers.readAt,
      season: players.season,
      sourceName: players.sourceName,
    })
    .from(clubSquadPlayers)
    .innerJoin(clubs, eq(clubs.id, clubSquadPlayers.clubId))
    .innerJoin(persons, eq(persons.id, clubSquadPlayers.personId))
    .innerJoin(players, and(eq(players.personId, persons.id), lte(players.season, season), tookPart()))
    .where(and(eq(clubs.slug, clubSlug), notExists(inOurSquad)))
    .orderBy(asc(persons.id), sql`${players.season} desc`, asc(players.id))
}
