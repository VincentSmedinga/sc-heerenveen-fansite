// The check report of the import of the old fansite (#880): what the import could not fill or
// did not trust, as a Markdown text in Dutch for the project owner and for #414, which fills in
// what Wikipedia still has to add. It reads the files and the database and writes nothing: the
// functions take only `select`, so the type forbids a write. It does not work anything out
// itself: it asks the steps, which hand over their notices as data (`deriveOldSiteMatches`,
// `deriveOldSiteGoals`, `deriveOldSitePlayers`, `judgeStoredOldSiteMatch`, `findOldSiteClubs`,
// `withoutCentenaryBookMatches`), so the report and the import can't disagree. The chapter
// about the cross tables of Wikipedia (#976) is worked out in `old-site-cross-tables.ts` and
// only written here.
import type { Match } from '@fansite/db/schema'

import { normaliseClubName } from '@fansite/db/clubs'
import { clubs, matches, matchGoals, matchReports, matchStatistics, players } from '@fansite/db/schema'
import { and, asc, eq, isNull } from 'drizzle-orm'

import type { OldSiteCrossTable } from './old-site-cross-tables.ts'
import type { OldSiteData } from './old-site-file.ts'
import type { OldSiteNameSpelling } from './old-site-name-clusters.ts'
import type { OldSiteReportAbout, OldSiteReportAnomalyCode, OldSiteReportNoteCode } from './old-site-record.ts'
import type { OldSiteDatabase } from './old-site-step.ts'
import type { OldSiteSubstitutionCorrection } from './old-site-substitution-corrections.ts'

import { withoutCentenaryBookMatches } from './centenary-book.ts'
import { findOldSiteClubs } from './old-site-clubs.ts'
import { deriveOldSiteGoals } from './old-site-goals.ts'
import { judgeStoredOldSiteMatch } from './old-site-lineups.ts'
import { deriveOldSiteMatches, matchKey, oldSiteSeason, oldSiteSource } from './old-site-matches.ts'
import { countOldSiteNames, findOldSiteNameClusters } from './old-site-name-clusters.ts'
import { deriveOldSitePlayers, oldSitePlayerIds } from './old-site-players.ts'
import { placeOldSiteMatchReports } from './old-site-reports.ts'
import { oldSiteSubstitutionCorrections } from './old-site-substitution-corrections.ts'

/** Everything the report says. */
export type OldSiteCheck = {
  /** Assists the record left empty. */
  assists: OldSiteCheckItem[]
  /** Cards and line-ups the import left out (no minute or place), and yellow cards it added. */
  cards: OldSiteCheckItem[]
  /**
   * The matches of the files that the centenary book has in the database, and their seasons:
   * the report leaves them alone, as the steps of the archive do (#1919).
   */
  centenaryBook: { matches: number; seasons: string[] }
  /** Clubs the old fansite spells in another way than the club in the database. */
  clubsLinked: string[]
  /** Clubs of the old fansite that have no club in the database. */
  clubsMissing: string[]
  /** Clubs made by the import: no Wikipedia page, and no match from another source. */
  clubsNew: string[]
  /** How many clubs have the name of the old fansite. */
  clubsSame: number
  /** Lines of the list of corrections of substitutions (#1915) that do not fit the files. */
  corrections: OldSiteCheckItem[]
  goals: OldSiteCheckItem[]
  /** Names that look alike and may be one person, for the owner to decide. */
  nameClusters: OldSiteNameSpelling[][]
  /** Matches of the files that are not in the database. */
  notInDatabase: OldSiteCheckItem[]
  /** Matches in the database from the old fansite that the files don't have. */
  notInFile: OldSiteCheckItem[]
  /**
   * Players of the old matches (source `wedstrijdgegevens`) that `personen` left without a
   * person.
   */
  personless: string[]
  /** Players whose name comes from their code. */
  players: OldSiteCheckPlayer[]
  /** Match records that are `bezig`, each with the reasons. */
  recordsBezig: OldSiteCheckItem[]
  /** The remarks of the old editors, with whether the import copied them. */
  remarks: (OldSiteCheckItem & { copied: boolean })[]
  /** The written reports (issue 2871): in the files and in the database. */
  reports: OldSiteCheckMatchReports
  /** Rounds that have another number than the old fansite gave them. */
  rounds: OldSiteCheckItem[]
  /** Scorers who are not in the line-up of their team. */
  scorers: OldSiteCheckItem[]
  seasons: OldSiteCheckSeason[]
  total: OldSiteCheckSeason
  /** Yellow cards the record has with an empty minute. */
  yellowWithoutMinute: number
}

/** The database as the report uses it: it can only read. */
export type OldSiteCheckDatabase = Pick<OldSiteDatabase, 'select'>

/** One line of a list: a match and what is wrong with it. */
export type OldSiteCheckItem = { match: OldSiteCheckMatch; text: string }

/** A match as the lists name it: the season, the competition, the day and the opponent. */
export type OldSiteCheckMatch = { competition: string; date: string; opponent: string; season: string }

/** The written reports of the files and of the database, counted. */
export type OldSiteCheckMatchReports = {
  /** Rows of `match_reports`. */
  inDatabase: number
  /** Reports of the files with the text of at least one half. */
  withHalves: number
  /** Reports of the files with a summary only, or with no half at all. */
  withoutHalves: number
  /** Reports of the files that no match takes, each as `season code`. */
  withoutMatch: string[]
}

/** A player whose code has no row in the old table `speler`. */
export type OldSiteCheckPlayer = { code: string; name: string; seasons: string[] }

/** The numbers of one season, or of all of them. */
export type OldSiteCheckSeason = {
  /** Matches with a day and no time. */
  dateOnly: number
  /** Matches with goals that add up to the score, also a match without goals. */
  goalsAddUp: number
  /** Matches with a score and no goals. */
  goalsNone: number
  /** Matches with part of the goals. */
  goalsPartial: number
  /** Matches that are in the database. */
  inDatabase: number
  /** Matches in the files. */
  inFile: number
  recordsBezig: number
  recordsKlaar: number
  season: string
  withAttendance: number
  withLineup: number
  withReferee: number
  withStatistics: number
}

const months = [
  'januari',
  'februari',
  'maart',
  'april',
  'mei',
  'juni',
  'juli',
  'augustus',
  'september',
  'oktober',
  'november',
  'december',
]

/** `1999-08-14` as `14 augustus 1999`. */
export function dutchDate(date: string): string {
  const [year = '', month = '', day = ''] = date.split('-')

  return `${Number(day)} ${months[Number(month) - 1] ?? month} ${year}`
}

const cardNames: Readonly<Record<string, string>> = {
  geel: 'gele kaart',
  'geel-rood': 'geel-rode kaart',
  rood: 'rode kaart',
}

const cardName = (kind: string | undefined) => cardNames[kind ?? ''] ?? 'kaart'

const minuteText = (minute: null | number | undefined) =>
  minute === null || minute === undefined ? 'minuut onbekend' : `minuut ${minute}`

/** What a notice of the report says, in Dutch, from its code and what it is about. */
export function describeNotice(
  code: OldSiteReportAnomalyCode | OldSiteReportNoteCode,
  about: OldSiteReportAbout,
): string {
  const { kind, minute, other, subject } = about
  const goal = `${other ?? 'onbekend'} (${minuteText(minute)})`

  switch (code) {
    case 'assist-empty':
      return kind === 'penalty'
        ? `assist van ${subject} bij de strafschop van ${goal}: weggelaten`
        : kind === 'own-goal'
          ? `assist van ${subject} bij het eigen doelpunt van ${goal}: weggelaten`
          : `assist van ${subject} is de doelpuntenmaker zelf (${goal}): leeg gelaten`
    case 'assist-not-found':
      return `assist van ${subject} bij het doelpunt van ${goal}: staat niet in de opstelling van het team, leeg gelaten`
    case 'card-not-in-lineup':
      return `${cardName(kind)} voor ${subject}: staat niet in de opstelling (de trainer of geen speler), weggelaten`
    case 'card-twice':
      return `${subject} heeft twee keer een ${cardName(kind)}: de tweede is weggelaten`
    case 'correction-does-not-fit':
      return kind === 'no-substitute'
        ? `de correctie '${subject}' erin voor '${other ?? 'onbekend'}' past niet: '${subject}' valt in deze wedstrijd niet in`
        : `de correctie '${subject}' erin voor '${other ?? 'onbekend'}' past niet: '${other ?? 'onbekend'}' gaat niet in ${minuteText(minute)} eruit of is al vervangen`
    case 'duplicate-player':
      return `${subject} staat twee keer in de opstelling: de tweede is weggelaten`
    case 'early-exit':
      return `${subject} gaat in ${minuteText(minute)} eruit zonder invaller en zonder rode kaart`
    case 'goal-scorer-not-found':
      return `doelpuntenmaker ${subject} (${minuteText(minute)}) staat niet in de opstelling`
    case 'no-player-row':
      return kind === 'code'
        ? `de code '${subject}' in de opstelling is geen speler`
        : kind === 'no-name'
          ? 'een speler in de opstelling heeft geen naam'
          : kind === 'long-name'
            ? `de naam '${subject}' is te lang voor de database`
            : `${subject} heeft geen rij bij de spelers van het seizoen`
    case 'no-substitute-out':
      return `${subject} komt in ${minuteText(minute)} erin en niemand van het team gaat er dan uit`
    case 'red-card-without-minute':
      return `${cardName(kind)} voor ${subject}: geen minuut en ook geen minuut van weggaan, weggelaten`
    case 'unknown-substitute-out':
      return `${subject} komt in ${minuteText(minute)} erin, op het einde van de wedstrijd, en het archief zegt niet wie eruit ging`
    case 'unusable-minute':
      return kind === 'lineup'
        ? `${subject} komt erin of gaat eruit na minuut 120: de speler is weggelaten`
        : `${cardName(kind)} voor ${subject} valt na minuut 120: weggelaten`
    case 'yellow-derived':
      return `${subject} heeft een geel-rode kaart en geen gele kaart: de gele kaart is afgeleid, zonder minuut`
  }
}

/** The text of a rule of `@fansite/shared/match-record`, without its closing full stop. */
const ruleText = (code: string, message: string) =>
  `regel \`${code}\`: ${message
    .replace(/\s+/gu, ' ')
    .replace(/[.!?]+$/u, '')
    // A rule may say two sentences; the report keeps one sentence to a line.
    .replace(/[.!?] (\p{Lu})/gu, (_, letter: string) => `; ${letter.toLowerCase()}`)}`

const emptySeason = (season: string): OldSiteCheckSeason => ({
  dateOnly: 0,
  goalsAddUp: 0,
  goalsNone: 0,
  goalsPartial: 0,
  inDatabase: 0,
  inFile: 0,
  recordsBezig: 0,
  recordsKlaar: 0,
  season,
  withAttendance: 0,
  withLineup: 0,
  withReferee: 0,
  withStatistics: 0,
})

/**
 * Works out the report from the files and the database. It reads and never writes. A match
 * that is not in the database as a match of the old fansite counts in the files and in the
 * list `notInDatabase`, and has no numbers of the database. A match that the centenary book has
 * in the database counts nowhere, as the steps of the archive leave it alone (#1919).
 * `corrections` are the substitutions the step `opstellingen` takes from its list (#1915).
 */
export async function buildOldSiteCheck(
  db: OldSiteCheckDatabase,
  data: OldSiteData,
  corrections: readonly OldSiteSubstitutionCorrection[] = oldSiteSubstitutionCorrections,
): Promise<OldSiteCheck> {
  const byCode = new Map(data.players.map((player) => [player.code, player]))
  const book = await withoutCentenaryBookMatches(db, data.matches, data.clubs)
  const derived = deriveOldSiteMatches(book.matches)
  const clubNames = new Map(data.clubs.map((club) => [club.code, club.name]))
  const seasons = [...new Set(derived.flatMap((one) => (one.values === null ? [] : [one.values.season])))]
  const playerIds = await oldSitePlayerIds(db, seasons)
  const allMatches = await db.select().from(matches)
  const stored = new Map<string, Match>()
  const otherSourceClubs = new Set<number>()

  for (const row of allMatches) {
    if (row.dataSource === oldSiteSource) {
      stored.set(matchKey(row), row)
    } else {
      otherSourceClubs.add(row.clubId)
    }
  }

  const withStatistics = new Set((await db.select().from(matchStatistics)).map((row) => row.matchId))
  const goalsOf = new Map<number, (typeof matchGoals.$inferSelect)[]>()

  for (const row of await db.select().from(matchGoals).orderBy(asc(matchGoals.id))) {
    goalsOf.set(row.matchId, [...(goalsOf.get(row.matchId) ?? []), row])
  }

  const check: OldSiteCheck = {
    assists: [],
    cards: [],
    centenaryBook: { matches: data.matches.length - book.matches.length, seasons: book.seasons },
    clubsLinked: [],
    clubsMissing: [],
    clubsNew: [],
    clubsSame: 0,
    corrections: [],
    goals: [],
    nameClusters: [],
    notInDatabase: [],
    notInFile: [],
    personless: [],
    players: [],
    recordsBezig: [],
    remarks: [],
    reports: { inDatabase: 0, withHalves: 0, withoutHalves: 0, withoutMatch: [] },
    rounds: [],
    scorers: [],
    seasons: [],
    total: emptySeason('Totaal'),
    yellowWithoutMinute: 0,
  }
  const perSeason = new Map<string, OldSiteCheckSeason>()
  const keys = new Set<string>()

  for (const one of derived) {
    const { match, values } = one
    const clubName = clubNames.get(one.clubCode) ?? one.clubCode

    if (values === null) {
      const day = match.dateTime.slice(0, 10)

      check.notInDatabase.push({
        match: { competition: `code ${match.competition}`, date: day, opponent: clubName, season: match.season },
        text: one.skip ?? 'niet te gebruiken',
      })
      continue
    }

    const label: OldSiteCheckMatch = {
      competition: values.competition,
      date: values.matchDate,
      opponent: clubName,
      season: values.season,
    }
    const before = stored.get(matchKey(values))
    const season = perSeason.get(values.season) ?? emptySeason(values.season)

    perSeason.set(values.season, season)
    season.inFile += 1

    if (values.kickoffAt === null) {
      season.dateOnly += 1
    }

    const goalState = deriveOldSiteGoals(
      match,
      { against: values.goalsAgainst ?? 0, for: values.goalsFor ?? 0 },
      byCode,
    )

    if (goalState.state === 'adds-up') {
      season.goalsAddUp += 1
    } else if (goalState.state === 'none') {
      season.goalsNone += 1
    } else {
      season.goalsPartial += 1
    }
    if (goalState.state !== 'adds-up') {
      const listed = goalState.listed.for + goalState.listed.against

      check.goals.push({
        match: label,
        text:
          goalState.state === 'none'
            ? `uitslag ${values.goalsFor}-${values.goalsAgainst}, geen doelpunten in het bestand`
            : `uitslag ${values.goalsFor}-${values.goalsAgainst}, maar ${listed} ${listed === 1 ? 'doelpunt' : 'doelpunten'} in het bestand (${goalState.listed.for}-${goalState.listed.against})`,
      })
    }
    if (match.lineup.length > 0) {
      season.withLineup += 1
    }
    if (match.note !== null && match.note.trim() !== '') {
      check.remarks.push({ copied: values.note !== null, match: label, text: match.note.trim() })
    }

    // The round: only a league has rounds of its own to compare with. In a cup the old fansite
    // numbered the rounds of the cup, and the import counts the matches.
    const number = Number(/(\d+)$/u.exec(values.round)?.[1])

    if (values.round.startsWith('Speelronde') && match.round !== null && match.round > 0 && match.round !== number) {
      check.rounds.push({
        match: label,
        text: `de oude fansite had ronde ${match.round}, de database heeft ronde ${number}`,
      })
    }

    if (before === undefined) {
      check.notInDatabase.push({ match: label, text: 'niet in de database als wedstrijd van de oude fansite' })
      continue
    }

    keys.add(matchKey(values))
    season.inDatabase += 1

    if (before.referee !== null) {
      season.withReferee += 1
    }
    if (before.attendance !== null) {
      season.withAttendance += 1
    }
    if (withStatistics.has(before.id)) {
      season.withStatistics += 1
    }
    if (match.lineup.length === 0) {
      continue
    }

    const { verdict, wanted } = judgeStoredOldSiteMatch(
      match,
      values.season,
      before,
      goalsOf.get(before.id) ?? [],
      byCode,
      playerIds,
      corrections,
    )

    if (verdict.status === 'klaar') {
      season.recordsKlaar += 1
    } else {
      season.recordsBezig += 1
      check.recordsBezig.push({
        match: label,
        text: [
          ...wanted.anomalies.map((anomaly) => describeNotice(anomaly.code, anomaly.about)),
          ...[...new Map(verdict.check.errors.map((issue) => [issue.code, issue])).values()].map((issue) =>
            ruleText(issue.code, issue.message),
          ),
        ].join('; '),
      })
    }

    check.yellowWithoutMinute += wanted.cards.filter((card) => card.kind === 'geel' && card.minute === null).length

    for (const note of wanted.notes) {
      const item = { match: label, text: describeNotice(note.code, note.about) }

      if (note.code === 'card-not-in-lineup' || note.code === 'yellow-derived') {
        check.cards.push(item)
      } else if (note.code === 'goal-scorer-not-found') {
        check.scorers.push(item)
      } else if (note.code === 'assist-empty' || note.code === 'assist-not-found') {
        check.assists.push(item)
      } else if (note.code === 'correction-does-not-fit') {
        check.corrections.push(item)
      }
    }
    for (const anomaly of wanted.anomalies) {
      if (
        anomaly.code === 'red-card-without-minute' ||
        (anomaly.code === 'unusable-minute' && anomaly.about.kind !== 'lineup')
      ) {
        check.cards.push({ match: label, text: describeNotice(anomaly.code, anomaly.about) })
      }
    }
  }

  const total = check.total

  check.seasons = [...perSeason.values()].toSorted((a, b) => a.season.localeCompare(b.season))

  for (const season of check.seasons) {
    for (const key of Object.keys(total) as (keyof OldSiteCheckSeason)[]) {
      if (key !== 'season') {
        total[key] += season[key]
      }
    }
  }

  for (const row of stored.values()) {
    if (!keys.has(matchKey(row))) {
      check.notInFile.push({
        match: { competition: row.competition, date: row.matchDate, opponent: row.opponent, season: row.season },
        text: `staat in de database als wedstrijd van de oude fansite (${row.round}), maar niet in de bestanden`,
      })
    }
  }

  // The players whose name comes from their code, once for each code with their seasons.
  const byPlayer = new Map<string, OldSiteCheckPlayer>()

  for (const player of deriveOldSitePlayers(data.matches, data.players)) {
    if (player.nameFromCode) {
      const one = byPlayer.get(player.code) ?? { code: player.code, name: player.name, seasons: [] }

      one.seasons.push(player.season)
      byPlayer.set(player.code, one)
    }
  }
  check.players = [...byPlayer.values()].toSorted((a, b) => a.name.localeCompare(b.name))

  const personless = new Map<string, Set<string>>()

  for (const row of await db
    .select({ name: players.sourceName, season: players.season })
    .from(players)
    .where(and(eq(players.source, 'wedstrijdgegevens'), isNull(players.personId)))) {
    personless.set(row.name, (personless.get(row.name) ?? new Set()).add(row.season))
  }

  check.personless = [...personless]
    .toSorted(([a], [b]) => a.localeCompare(b))
    .map(([name, seasons]) => `${name}, ${[...seasons].toSorted().join(', ')}`)
  check.nameClusters = findOldSiteNameClusters(countOldSiteNames(data))

  // The written reports: how many the files have, how many the database has and which have no
  // match.
  for (const report of data.reports) {
    if (report.firstHalf === undefined && report.secondHalf === undefined) {
      check.reports.withoutHalves += 1
    } else {
      check.reports.withHalves += 1
    }
  }
  check.reports.inDatabase = (await db.select({ id: matchReports.matchId }).from(matchReports)).length
  check.reports.withoutMatch = (await placeOldSiteMatchReports(db, data)).skipped.map(
    ({ matchReport }) => `${oldSiteSeason(matchReport.season)} ${matchReport.matchCode}`,
  )

  // The clubs: new, linked to a club that was there, or the same.
  const clubRows = new Map((await db.select().from(clubs)).map((row) => [row.id, row]))

  for (const { club, old } of await findOldSiteClubs(db, data.clubs)) {
    if (club === undefined) {
      check.clubsMissing.push(`${old.name} (${old.code})`)
    } else if (clubRows.get(club.id)?.wikipediaPage === null && !otherSourceClubs.has(club.id)) {
      check.clubsNew.push(
        normaliseClubName(club.name) === normaliseClubName(old.name)
          ? `${old.name} (${old.code})`
          : `${old.name} (${old.code}): club ${club.name}`,
      )
    } else if (normaliseClubName(club.name) === normaliseClubName(old.name)) {
      check.clubsSame += 1
    } else {
      check.clubsLinked.push(`${old.name} (${old.code}): club ${club.name}`)
    }
  }

  return check
}

const tableColumns: readonly [header: string, value: (season: OldSiteCheckSeason) => number | string][] = [
  ['Seizoen', (season) => season.season],
  ['Bestand', (season) => season.inFile],
  ['Database', (season) => season.inDatabase],
  ['Goals kloppen', (season) => season.goalsAddUp],
  ['Geen goals', (season) => season.goalsNone],
  ['Deel van goals', (season) => season.goalsPartial],
  ['Opstelling', (season) => season.withLineup],
  ['Klaar', (season) => season.recordsKlaar],
  ['Bezig', (season) => season.recordsBezig],
  ['Scheids', (season) => season.withReferee],
  ['Publiek', (season) => season.withAttendance],
  ['Cijfers', (season) => season.withStatistics],
  ['Alleen datum', (season) => season.dateOnly],
]

/** The line about the matches of the centenary book that the report leaves alone (#1919). */
function centenaryBookLine({ matches, seasons }: OldSiteCheck['centenaryBook']): string {
  const named = seasons.length < 2 ? seasons.join('') : `${seasons.slice(0, -1).join(', ')} en ${seasons.at(-1)}`

  return `${matches} ${matches === 1 ? 'wedstrijd' : 'wedstrijden'} van ${named} ${matches === 1 ? 'komt' : 'komen'} uit het jubileumboek: het verslag laat die met rust, net als de stappen van het archief, en telt die nergens mee.`
}

const itemText = ({ match, text }: OldSiteCheckItem) =>
  `${match.season}, ${match.competition}, ${dutchDate(match.date)}, ${match.opponent}: ${text}`

/**
 * The report as Markdown: an introduction, a table per season and the lists. `crossTables` is
 * the comparison with the cross tables of Wikipedia, a part for each season that was asked for.
 * A season with matches of the centenary book has only the number of differences, because the
 * report on the host is public; `bookDetails` names them (#1919).
 */
export function formatOldSiteCheck(
  check: OldSiteCheck,
  today: string,
  crossTables: readonly OldSiteCrossTable[] = [],
  { bookDetails = false }: { bookDetails?: boolean } = {},
): string {
  const lines: string[] = []
  const section = (title: string, intro: string[], items: string[]) => {
    lines.push('', `## ${title}`, '', ...intro)

    if (items.length === 0) {
      lines.push('', 'Geen.')

      return
    }

    lines.push('', ...items.map((item) => `- ${item}`))
  }

  lines.push(
    '# Oude wedstrijden: wat ontbreekt of niet klopt',
    '',
    'Dit controleverslag laat zien wat de import van de wedstrijden van de oude fansite (1990 tot 2007) niet kon vullen, of niet vertrouwde.',
    'De projecteigenaar leest het, en het issue over de aanvulling met Wikipedia (#414) gebruikt het om te zien wat daar nog bij moet.',
    `Gemaakt op ${dutchDate(today)}, op een database met de import van de bestanden in \`apps/importer/data/oude-fansite\`.`,
    'Maak het opnieuw na de import met `pnpm --silent import:old-site --report > docs/oude-wedstrijden-hiaten.md`, of met de workflow _Import old site_ en de keuze `report`.',
    'De opdracht leest de bestanden en de database en schrijft niets in de database.',
    'Voor de kruistabellen vraagt ze Wikipedia om één pagina per seizoen.',
    'Het controleverslag noemt namen zoals ze in de wedstrijd stonden, op de samengevoegde spellingen na.',
    '',
    '## Per seizoen',
    '',
    `| ${tableColumns.map(([header]) => header).join(' | ')} |`,
    `| ${tableColumns.map((_, index) => (index === 0 ? '---' : '---:')).join(' | ')} |`,
    ...[...check.seasons, check.total].map(
      (season) => `| ${tableColumns.map(([, value]) => value(season)).join(' | ')} |`,
    ),
    '',
    'Bestand en Database zijn het aantal wedstrijden in de bestanden en in de database.',
    'Goals kloppen telt de wedstrijden waarvan de doelpunten optellen tot de uitslag, ook een wedstrijd zonder doelpunten.',
    'Geen goals en Deel van goals zijn de wedstrijden waarvan de doelpunten ontbreken of niet optellen: die krijgen geen doelpunten in de database.',
    'Opstelling telt de wedstrijden met een opstelling in de bestanden, Klaar en Bezig de wedstrijdgegevens van die wedstrijden.',
    'Scheids, Publiek en Cijfers zijn de wedstrijden met een scheidsrechter, toeschouwers en statistieken in de database.',
    'Alleen datum zijn de wedstrijden met een dag en zonder aanvangstijd.',
  )

  if (check.centenaryBook.matches > 0) {
    lines.push(centenaryBookLine(check.centenaryBook))
  }

  section(
    'Wedstrijden die niet in de database staan',
    ['De bestanden hebben deze wedstrijden, de database niet als wedstrijd van de oude fansite.'],
    check.notInDatabase.map(itemText),
  )
  section(
    'Wedstrijden in de database die niet in de bestanden staan',
    ["De import haalt zo'n wedstrijd nooit weg."],
    check.notInFile.map(itemText),
  )
  section(
    'Rondes met een ander nummer',
    [
      'De import nummert de speelrondes van een competitie op de volgorde van de datum, want de nummers van de oude fansite zijn niet te vertrouwen.',
      'Bij de beker staan alleen de nummers van de wedstrijden; die worden niet vergeleken.',
    ],
    check.rounds.map(itemText),
  )
  section(
    'Wedstrijden met een opmerking van de oude fansite',
    [
      'Alleen een opmerking die een bezoeker iets zegt, gaat mee naar de wedstrijd (overgenomen).',
      'De andere zijn werkaantekeningen van de oude redacteuren en zijn niet gekopieerd.',
    ],
    check.remarks.map((remark) =>
      itemText({ ...remark, text: `${remark.text} (${remark.copied ? 'overgenomen' : 'niet overgenomen'})` }),
    ),
  )
  section(
    'Doelpunten die niet optellen',
    [
      "Zo'n wedstrijd krijgt geen doelpunten, want een lijst die de uitslag tegenspreekt, spreekt ook de bezoeker tegen.",
    ],
    check.goals.map(itemText),
  )
  lines.push(
    '',
    '## Uitslagen naast de kruistabellen van Wikipedia',
    '',
    'De pagina van een seizoen op de Nederlandse Wikipedia heeft een kruistabel met de uitslagen van de competitie.',
    'Hier staan de wedstrijden van sc Heerenveen waarvan de uitslag in de database anders is dan in die tabel, en de wedstrijden die in de tabel staan en niet in de database.',
    'De thuisclub staat eerst in een uitslag.',
    'De tabel heeft geen datums, dus die zijn niet vergeleken.',
    'De import verandert hier niets aan: de redactie verbetert een wedstrijd in het beheer.',
  )
  if (crossTables.length === 0) {
    lines.push('', 'Geen: de bestanden hebben geen competitiewedstrijden van 1990/91 tot en met 2006/07.')
  }
  for (const table of crossTables) {
    lines.push(
      '',
      `### ${table.season}, ${table.competition}`,
      '',
      `Bron: [${table.title}](${table.url}) op Wikipedia.`,
      '',
    )
    if (table.unreadable !== null) {
      lines.push(`De kruistabel is niet te lezen: ${table.unreadable}.`)
    } else if (table.fromBook && !bookDetails) {
      const count = table.lines.length + table.corrected.length

      lines.push(
        `${count === 0 ? 'Geen' : count} ${count === 1 ? 'verschil' : 'verschillen'} in de ${table.compared} uitslagen van de tabel.`,
        'De wedstrijden van dit seizoen komen uit het jubileumboek, dus hier staat alleen het aantal.',
      )
      continue
    } else if (table.lines.length === 0) {
      lines.push(
        `Geen verschillen in de ${table.compared} uitslagen van de tabel${table.corrected.length === 0 ? '' : ', behalve de gecorrigeerde hieronder'}.`,
      )
    } else {
      lines.push(...table.lines.map((line) => `- ${line}`))
    }
    if (table.unreadable === null && table.corrected.length > 0) {
      lines.push('', 'Gecorrigeerd in de code, de kruistabel van Wikipedia zelf heeft een andere uitslag:', '')
      lines.push(...table.corrected.map((line) => `- ${line}`))
    }
  }

  section(
    'Geschreven verslagen',
    [
      `De bestanden hebben ${check.reports.withHalves + check.reports.withoutHalves} geschreven verslagen: ${check.reports.withHalves} met een verslag van een helft en ${check.reports.withoutHalves} zonder.`,
      `In de database staan er ${check.reports.inDatabase}.`,
      'Hieronder staan de geschreven verslagen die bij geen wedstrijd horen.',
    ],
    check.reports.withoutMatch,
  )
  section(
    'Wedstrijdgegevens die bezig zijn',
    [
      'Wedstrijdgegevens zijn klaar als de regels geen fout vinden en er niets is weggelaten of twijfelachtig is.',
      'Anders is het bezig, met de reden hier.',
    ],
    check.recordsBezig.map(itemText),
  )
  section(
    'Spelers van wie de code geen rij in de oude tabel had',
    ['De naam is gemaakt uit de code, dus de schrijfwijze kan afwijken.'],
    check.players.map((player) => `${player.name} (\`${player.code}\`), ${player.seasons.join(', ')}`),
  )
  section(
    'Spelers zonder persoon',
    [
      'De stap `personen` koppelt een speler alleen aan een Wikipedia-titel als het zeker is: de titel bestaat en wijst naar een voetballer.',
      'Bij twijfel (geen artikel, een doorverwijspagina, geen voetballer) blijft de speler zonder persoon; de reden staat in het logboek van de import.',
    ],
    check.personless,
  )
  section(
    'Kaarten die de import oversloeg of afleidde',
    [
      'Kaarten van de trainer en van iemand die niet in de opstelling staat, en rode kaarten zonder minuut en zonder minuut van weggaan.',
      'Een geel-rode kaart zonder gele kaart krijgt een gele kaart zonder minuut: de oude fansite schreef de twee als één kaart.',
      `Daarnaast hebben ${check.yellowWithoutMinute} gele kaarten een lege minuut in de gegevens, want de oude fansite kende de minuut niet (ook de afgeleide).`,
    ],
    check.cards.map(itemText),
  )
  section(
    'Correcties van wissels die niet passen',
    [
      'Een regel van de lijst `oldSiteSubstitutionCorrections` die niet op de bestanden past.',
      'De import leidt de wissel dan af alsof de regel er niet is.',
    ],
    check.corrections.map(itemText),
  )
  section(
    'Doelpuntenmakers die niet in de opstelling staan',
    ["Zo'n doelpunt heeft in de gegevens geen speler."],
    check.scorers.map(itemText),
  )
  section('Assists zonder speler', ['Deze assists zijn leeg gelaten in de gegevens.'], check.assists.map(itemText))
  section(
    'Namen om te beslissen',
    [
      'Deze namen lijken op elkaar en horen misschien bij één persoon.',
      'Namen die zeker één persoon zijn, of waarvan de projecteigenaar de paren goedkeurde, hebben de schrijfwijze van nl.wikipedia gekregen (en.wikipedia als nl geen artikel heeft).',
      'De import laat ze zoals ze zijn, en de projecteigenaar beslist per groep.',
      'Tussen haakjes staat hoe vaak de spelling in de opstellingen, doelpunten, kaarten en assists voorkomt.',
      'Een groep kan ook uit twee mensen bestaan, zoals Michel Vonk en Michel Vorm.',
    ],
    check.nameClusters.map((group) => group.map((one) => `${one.name} (${one.count})`).join(' / ')),
  )
  section(
    'Nieuwe clubs',
    [
      'De import maakte deze clubs, zonder Wikipedia-pagina; de import van Wikipedia geeft ze die zodra een wedstrijd ze noemt.',
    ],
    check.clubsNew,
  )
  section(
    'Clubs gekoppeld aan een bestaande club',
    ['De oude fansite schrijft deze clubs anders dan de club in de database.'],
    check.clubsLinked,
  )

  lines.push('', `${check.clubsSame} clubs hebben dezelfde naam als in de oude fansite.`)

  if (check.clubsMissing.length > 0) {
    section('Clubs zonder club in de database', [], check.clubsMissing)
  }

  return `${lines.join('\n')}\n`
}
