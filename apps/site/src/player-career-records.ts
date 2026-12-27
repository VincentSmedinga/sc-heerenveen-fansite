import type { AllTimeMatch, SquadPerson } from './all-time-players'
import type { EveryPlayerFacts } from './player-seasons'

import { matchKey, personNames, personOfKey, yearsAtClub } from './all-time-players'
import { type CompetitionChoice, competitionMembers, countsFor } from './competition'
import { keyOf, scorerLine, scorerSortName, topScorersOf } from './matches'
import { playerHref } from './player-address'
import { type NameParts, personNameParts, personSortName } from './player-name'
import { playerSeasonsOf } from './player-seasons'

/**
 * The records of the cards Reeksen, Trouw, Posities and Tegenstanders of the page Records of
 * Spelers. Matches and clean sheets are counted by `playerSeasonsOf`, as on the page of a
 * player, and goals as the records of the other cards count them. A record the data has
 * nothing for is left out, and players who share a record are all in it.
 */

/** Who holds a record, with what stands under the name. */
export type CareerHolder = NameParts & {
  /** The first and the last day of a series. */
  days?: { from: string; to: string }
  href?: string | undefined
  key: string
  /** The club the goals were against. */
  opponent?: string
  /** The years with the club, such as `1996–2009`. */
  years?: string
}

export type CareerRecord = { entries: [CareerHolder, ...CareerHolder[]]; value: number }

/** What is known of the players, by the id of the person. */
export type Persons = {
  people: ReadonlyMap<number, SquadPerson>
  seasonsOfPerson: ReadonlyMap<number, readonly string[]>
  traits: ReadonlyMap<number, { line: null | string }>
}

/** A series of one match is no series. */
const shortestSeries = 2

type Candidate = Sortable & { value: number }

/** A holder with the name a list is put in order by: the surname without its prefix. */
type Sortable = CareerHolder & { sort: string }

/**
 * The most matches and the most clean sheets, as the page of each player counts them, and the
 * most seasons in a squad. A clean sheet counts for a goalkeeper, as in the table of all
 * players. A squad is not of one competition, so the seasons are there for `all` only.
 */
export function loyaltyOf({ persons: facts }: EveryPlayerFacts, choice: CompetitionChoice, persons: Persons) {
  const only = competitionMembers(choice)
  const matches: Candidate[] = []
  const sheets: Candidate[] = []
  const seasons: Candidate[] = []

  for (const [id, own] of facts) {
    const holder = holderOf(id, persons)

    if (holder === undefined) {
      continue
    }

    const list = playerSeasonsOf(own, only)
    const sum = (figure: 'cleanSheets' | 'played') => list.reduce((total, season) => total + (season[figure] ?? 0), 0)

    matches.push({ ...holder, value: sum('played') })

    if (persons.traits.get(id)?.line === 'doelman') {
      sheets.push({ ...holder, value: sum('cleanSheets') })
    }
  }

  if (choice === 'all') {
    for (const [id, list] of persons.seasonsOfPerson) {
      const holder = holderOf(id, persons)

      if (holder !== undefined) {
        seasons.push({ ...holder, value: new Set(list).size })
      }
    }
  }

  return { matches: best(matches), seasons: best(seasons), sheets: best(sheets) }
}

/**
 * The player who scored against the most clubs, and the most goals of one player against one
 * club, over the goals the records count. A club that changed its name is one club.
 */
export function opponentRecordsOf(
  matches: readonly AllTimeMatch[],
  { matches: clubMatches }: Pick<EveryPlayerFacts, 'matches'>,
  choice: CompetitionChoice,
) {
  const clubOf = new Map(clubMatches.map((match) => [matchKey(match.season, match.competition, match.round), match]))
  const scorers = new Map<string, { against: Map<number, { club: string; goals: number }>; holder: Sortable }>()

  for (const match of matches) {
    const club = clubOf.get(matchKey(match.season, match.competition, match.round))

    if (club === undefined || !countsFor(match.competition, choice)) {
      continue
    }

    for (const goal of match.goals.filter((item) => item.ours && !item.ownGoal)) {
      const id = keyOf(goal)
      const { givenName, href, surname } = scorerLine(goal)
      const scorer = scorers.get(id) ?? {
        against: new Map(),
        holder: { givenName, href, key: id, sort: scorerSortName(goal), surname },
      }
      const before = scorer.against.get(club.clubId)?.goals ?? 0

      scorer.against.set(club.clubId, { club: club.clubName.replace(/\s*\*$/u, ''), goals: before + 1 })
      scorers.set(id, scorer)
    }
  }

  const all = [...scorers.values()]

  return {
    mostAgainstOne: best(
      all.flatMap(({ against, holder }) =>
        [...against].map(([clubId, { club, goals }]) => ({
          ...holder,
          key: `${holder.key}-${clubId}`,
          opponent: club,
          value: goals,
        })),
      ),
    ),
    mostClubs: best(all.map(({ against, holder }) => ({ ...holder, value: against.size }))),
  }
}

/**
 * The longest series of matches of the club in the choice in which a player scored, and in
 * which he was on the pitch. A match whose scorers we don't know ends a series of goals, and a
 * match without line-ups a series of appearances.
 */
export function playerStreaksOf(
  allMatches: readonly AllTimeMatch[],
  { matches: clubMatches, persons: facts }: EveryPlayerFacts,
  choice: CompetitionChoice,
  persons: Persons,
) {
  type Run = { from: string; length: number; to: string }

  const series = () => {
    const running = new Map<string, Run>()
    const ended: [string, Run][] = []

    return {
      /** Extends the series of those in `ids` with a match of `day`, and ends the others. */
      match(ids: ReadonlySet<string>, day: string) {
        for (const [id, run] of running) {
          if (!ids.has(id)) {
            ended.push([id, run])
            running.delete(id)
          }
        }

        for (const id of ids) {
          const run = running.get(id)

          running.set(id, { from: run?.from ?? day, length: (run?.length ?? 0) + 1, to: day })
        }
      },
      record(holder: (id: string) => Sortable | undefined) {
        return best(
          [...ended, ...running].flatMap(([id, run]) => {
            const found = holder(id)

            return found === undefined
              ? []
              : [{ ...found, days: { from: run.from, to: run.to }, key: `${id}-${run.from}`, value: run.length }]
          }),
          shortestSeries,
        )
      },
    }
  }

  const scored = series()
  const scorers = new Map<string, Sortable>()

  for (const match of allMatches) {
    if ((match.status !== 'played' && match.status !== 'result_unknown') || !countsFor(match.competition, choice)) {
      continue
    }

    const ids = new Set<string>()

    for (const goal of match.goals.filter((item) => item.ours && !item.ownGoal)) {
      const id = keyOf(goal)
      const { givenName, href, surname } = scorerLine(goal)

      ids.add(id)
      scorers.set(id, { givenName, href, key: id, sort: scorerSortName(goal), surname })
    }

    scored.match(ids, match.matchDate)
  }

  const onPitch = new Map<number, Set<string>>()

  for (const [person, own] of facts) {
    for (const { cameOn, match, starter } of own.appearances) {
      if (starter || cameOn) {
        onPitch.set(match.id, (onPitch.get(match.id) ?? new Set()).add(`person:${person}`))
      }
    }
  }

  const played = series()
  const inChoice = clubMatches.filter((match) => countsFor(match.competition, choice))

  for (const match of inChoice) {
    played.match(match.counted ? (onPitch.get(match.id) ?? new Set()) : new Set(), match.matchDate)
  }

  return {
    /** The matches of the choice, and how many of them have line-ups. */
    lineUps: { known: inChoice.filter((match) => match.counted).length, total: inChoice.length },
    played: played.record((id) => {
      const person = personOfKey(id)

      return person === undefined ? undefined : holderOf(person, persons)
    }),
    scored: scored.record((id) => scorers.get(id)),
  }
}

/**
 * The most goals of a defender, a midfielder and a forward, by the line we know the person in,
 * and of how many goals of the choice we know that line.
 */
export function positionRecordsOf(matches: readonly AllTimeMatch[], choice: CompetitionChoice, persons: Persons) {
  const scorers = topScorersOf([...matches], choice)
  const lineOf = (id: string) => {
    const person = personOfKey(id)

    return person === undefined ? null : (persons.traits.get(person)?.line ?? null)
  }
  const sortNames = new Map(
    matches.flatMap((match) => match.goals.map((goal) => [keyOf(goal), scorerSortName(goal)] as const)),
  )
  const inLine = (line: string) =>
    best(
      scorers
        .filter((scorer) => lineOf(scorer.id) === line)
        .map(({ givenName, goals, href, id, surname }) => {
          const person = personOfKey(id)
          const years = person === undefined ? '–' : yearsAtClub(persons.seasonsOfPerson.get(person))

          const sort = sortNames.get(id) ?? surname

          return { givenName, href, key: id, sort, surname, value: goals, ...(years === '–' ? {} : { years }) }
        }),
    )
  const total = scorers.reduce((sum, { goals }) => sum + goals, 0)
  const known = scorers.reduce((sum, { goals, id }) => sum + (lineOf(id) === null ? 0 : goals), 0)

  return {
    attacker: inLine('aanvaller'),
    defender: inLine('verdediger'),
    lines: { known, total },
    midfielder: inLine('middenvelder'),
  }
}

/** Those with the highest value, or nothing when no value reaches `least`. */
function best(candidates: readonly Candidate[], least = 1): CareerRecord | undefined {
  const value = candidates.reduce((most, candidate) => Math.max(most, candidate.value), 0)

  if (value < least) {
    return undefined
  }

  const [head, ...rest] = candidates
    .filter((candidate) => candidate.value === value)
    .sort(
      (a, b) =>
        (a.days?.from ?? '').localeCompare(b.days?.from ?? '') ||
        a.sort.localeCompare(b.sort, 'nl') ||
        (a.givenName ?? '').localeCompare(b.givenName ?? '', 'nl') ||
        a.key.localeCompare(b.key),
    )
    .map(holderWithout)

  return head === undefined ? undefined : { entries: [head, ...rest], value }
}

/** The name, the link and the years of a person, or undefined for one without a name. */
function holderOf(id: number, { people, seasonsOfPerson }: Persons): Sortable | undefined {
  const person = people.get(id)
  const parts = person === undefined ? undefined : personNameParts(personNames(person))
  const years = yearsAtClub(seasonsOfPerson.get(id))

  return person === undefined || parts === undefined
    ? undefined
    : {
        ...parts,
        href: playerHref(person.slug),
        key: `person:${id}`,
        sort: personSortName(personNames(person)),
        ...(years === '–' ? {} : { years }),
      }
}

/** A candidate without what it was ranked by. */
function holderWithout(candidate: Candidate): CareerHolder {
  const holder: CareerHolder & { sort?: string; value?: number } = { ...candidate }

  delete holder.sort
  delete holder.value

  return holder
}
