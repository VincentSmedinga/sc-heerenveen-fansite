// The import command, `pnpm run import`, and on the host the file that cron starts (see
// src/bundle.ts). It runs as soon as it loads, without `import.meta.main`, which Node only has
// since 24.2: an older Node 24 would skip the import and exit with 0. The command makes its own
// fetcher, which refuses every address that is not on the public internet.
//
// With `--status` it shows the health of the feeds instead (`pnpm run import:status`), so the
// host needs no second file. With `--season <season>` it reads one season that is over
// (`pnpm run import:season 2025/26`), once; the hourly import reads the current season only,
// and runs without any argument. With `--from-season <season>` it reads every season that is
// over from that season on, the oldest first (`pnpm run import:seasons 2020/21`). An option it
// doesn't know, a season without `--season` and a combination of the options stop it before it
// does anything.
//
// With `--squad <season>` it reads the squad of one season that is over from Wikipedia
// (`pnpm run import:squad 2007/08`), and with `--from-squad <season>` the squads of every
// season that is over from that season on (`pnpm run import:squads 1990/91`).
//
// With `--completeness` it works out again how likely it is that the squad of each season is
// whole, from the database and without a request (`pnpm run import:completeness`).
//
// With `--stadiums` it reads the home grounds of the clubs from Wikidata, for the clubs
// that were not read yet (`pnpm run import:stadiums`), under the lock of the import.
//
// With `--club-numbers` it searches the clubs without a Wikidata number by the name of the club
// on Wikipedia, for the clubs that were not searched yet (`pnpm run import:club-numbers`),
// under the lock of the import (#1341).
//
// With `--fill-stadiums` it gives the played matches without a stadium the home ground of their
// home club on the day, from the database and without a request
// (`pnpm run import:fill-stadiums`).
// The hourly import does the same as its last step, and speaks only when it filled a match.
//
// With `--no-wikipedia` the hourly import asks Wikipedia and Wikidata nothing. The trial run of
// a deploy uses it: it only has to show that the importer starts and reaches the database.
//
// With `--item-clubs` it works out again which professional clubs each headline names, from the
// database and without a request (`pnpm run import:item-clubs`).
//
// With `--old-site` it reads the match data of the old fansite (1990 to 2007) from the files in
// the repository, step by step (`pnpm run import:old-site`); `--dry-run` shows what it would do
// and writes nothing, and `--report` writes the check report as Markdown, also without writing
// anything to the database (`pnpm --silent run import:old-site --report`). Its step
// `jubileumboek` reads the files of the centenary book in the folder of
// `CENTENARY_BOOK_FOLDER`; `--book-details` names the matches and players of the book in the
// lines, which only count without it.
//
// With `--squad-list` it puts players in or takes them out of the squad of seasons, from the
// list in the folder of `SQUAD_LIST_FOLDER` (`pnpm --filter @fansite/importer
// import:squad-list`). It shows what it would do, and does it only with `--yes`; `--names`
// names the players in its lines, which only count without it.
//
// With `--staff-list` it stores the staff of seasons from the list in the folder of
// `STAFF_LIST_FOLDER` (`pnpm --filter @fansite/importer import:staff-list`). It shows what it
// would do, and does it only with `--yes`; `--names` names the people in its lines, which only
// count without it.
//
// With `--remove-centenary-book [season]` it takes the data of the centenary book out of the
// database again, of one season or of every season
// (`pnpm --filter @fansite/importer remove:centenary-book`). It shows what it would do, and
// does it only with `--yes`.
//
// Before any of them it checks that the database has every migration of this version (see
// `checkMigrations`), and stops with exit code 1 and one line when it doesn't.
//
// With `--check-mail` it checks that it can mail an alert: the settings are there and valid,
// and the mail server takes the login. It sends nothing. With `--test-mail` it sends one test
// mail to ALERT_MAIL_TO. Neither needs or opens the database (see mail-check.ts).
//
// With `--match-statistics` it writes the statistics of each match from the files of
// TheStatsAPI (`pnpm run import:match-statistics`); `--dry-run` writes nothing.
// With `--match-assists` it stores the assists of the files of TheStatsAPI per player and
// match (`pnpm run import:match-assists`); `--dry-run` writes nothing.
// With `--match-records` it writes match records of 2025/26 from the files of TheStatsAPI in
// the folder of `THESTATSAPI_FOLDER` (`pnpm run import:match-records`); `--dry-run` writes
// nothing.
//
// With `--daily-report` it sends the report of yesterday to REPORT_MAIL_TO at once, also when
// today's went out already (see daily-report.ts).
//
// With `--changes` it lists the changes of a match that wait for a decision, and with
// `--changes accept 12` or `--changes reject all` it decides them (`pnpm run import:changes`).
import { readDatabaseEnv } from '@fansite/db/env'
import { checkMigrations, describeMigrationCheck } from '@fansite/db/migration-check'
import { parseArgs } from 'node:util'

import { runCountryFactsCommand } from './country-facts.ts'
import { dailyReportUsage, runDailyReportCommand } from './daily-report.ts'
import { runFillStadiumsCommand } from './fill-stadiums.ts'
import { runChangesCommand } from './import-changes.ts'
import { runClubNumbersCommand } from './import-club-search.ts'
import { runStadiumsCommand } from './import-club-stadiums.ts'
import { runImport } from './import-feeds.ts'
import { matchAssistsUsage, runMatchAssistsImport } from './import-match-assists.ts'
import { matchRecordsUsage, runMatchRecordsImport } from './import-match-records.ts'
import { matchStatisticsUsage, runMatchStatisticsImport } from './import-match-statistics.ts'
import { oldSiteUsage, runOldSiteImport, runOldSiteReport } from './import-old-site.ts'
import { fromSeasonUsage, runSeasonImport, runSeasonsImport, seasonUsage } from './import-season.ts'
import { fromSquadUsage, runSquadImport, runSquadsImport, squadUsage } from './import-squads.ts'
import { runTablesImport, tablesUsage } from './import-tables.ts'
import { runCheckMail, runTestMail } from './mail-check.ts'
import { removeCentenaryBookUsage, runRemoveCentenaryBook } from './remove-centenary-book.ts'
import { runSquadList, squadListUsage } from './squad-list.ts'
import { runStaffList, staffListUsage } from './staff-list.ts'
import { showStatus } from './status.ts'
import { runCompletenessCommand } from './store-completeness.ts'
import { runItemClubsCommand } from './store-item-clubs.ts'

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: {
    'book-details': { type: 'boolean' },
    'book-list': { type: 'boolean' },
    changes: { type: 'boolean' },
    'check-mail': { type: 'boolean' },
    'club-numbers': { type: 'boolean' },
    completeness: { type: 'boolean' },
    'country-facts': { type: 'boolean' },
    'daily-report': { type: 'boolean' },
    'dry-run': { type: 'boolean' },
    'fill-stadiums': { type: 'boolean' },
    'from-season': { type: 'boolean' },
    'from-squad': { type: 'boolean' },
    'item-clubs': { type: 'boolean' },
    'match-assists': { type: 'boolean' },
    'match-records': { type: 'boolean' },
    'match-statistics': { type: 'boolean' },
    names: { type: 'boolean' },
    'no-wikipedia': { type: 'boolean' },
    'old-site': { type: 'boolean' },
    'remove-centenary-book': { type: 'boolean' },
    report: { type: 'boolean' },
    season: { type: 'boolean' },
    squad: { type: 'boolean' },
    'squad-list': { type: 'boolean' },
    stadiums: { type: 'boolean' },
    'staff-list': { type: 'boolean' },
    status: { type: 'boolean' },
    tables: { type: 'boolean' },
    'test-mail': { type: 'boolean' },
    yes: { type: 'boolean' },
  },
})
const fromSeason = values['from-season']
const fromSquad = values['from-squad']
const modes = [
  values.changes,
  values['check-mail'],
  values['club-numbers'],
  values.completeness,
  values['country-facts'],
  values['daily-report'],
  values['fill-stadiums'],
  fromSeason,
  fromSquad,
  values['item-clubs'],
  values['match-assists'],
  values['match-records'],
  values['match-statistics'],
  values['old-site'],
  values['remove-centenary-book'],
  values.season,
  values.squad,
  values['squad-list'],
  values.stadiums,
  values['staff-list'],
  values.status,
  values.tables,
  values['test-mail'],
].filter(Boolean).length
const wrongArguments =
  modes > 1 ||
  (values['no-wikipedia'] === true && modes > 0) ||
  (values['dry-run'] === true &&
    values['old-site'] !== true &&
    values['match-assists'] !== true &&
    values['match-records'] !== true &&
    values['match-statistics'] !== true) ||
  (values.report === true && (values['old-site'] !== true || values['dry-run'] === true)) ||
  (values['book-details'] === true && values['old-site'] !== true) ||
  (values.yes === true &&
    values['remove-centenary-book'] !== true &&
    values['squad-list'] !== true &&
    values['staff-list'] !== true) ||
  (values.names === true && values['squad-list'] !== true && values['staff-list'] !== true) ||
  (values['book-list'] === true && (values['old-site'] !== true || values.report === true)) ||
  (values.season === true ||
  fromSeason === true ||
  values.squad === true ||
  fromSquad === true ||
  values['remove-centenary-book'] === true ||
  values.tables === true
    ? positionals.length > 1
    : values.changes !== true && positionals.length > 0)

if (wrongArguments) {
  console.error(
    `Wrong arguments. ${seasonUsage}\n${fromSeasonUsage}\n${squadUsage}\n${fromSquadUsage}\n${tablesUsage}\n${oldSiteUsage}\n${removeCentenaryBookUsage}\n${squadListUsage}\n${staffListUsage}\n${matchAssistsUsage}\n${matchRecordsUsage}\n${matchStatisticsUsage}\n${dailyReportUsage}\nOr use --status alone, --old-site (alone, or with --dry-run or --report, and --book-details or --book-list) alone, --completeness alone, --club-numbers alone, --fill-stadiums alone, --item-clubs alone, --check-mail alone, --test-mail alone, --changes, or no argument for the hourly import, which --no-wikipedia keeps off Wikipedia and Wikidata.`,
  )
  process.exit(2)
}

// Before anything about the database: these two only ask whether a mail can go out. The exit
// also ends a connection that the mail server keeps open.
if (values['check-mail'] || values['test-mail']) {
  process.exit(values['check-mail'] ? await runCheckMail() : await runTestMail())
}

const { DATABASE_URL } = readDatabaseEnv()

// The site migrates the database when the host starts it, so an import that runs before the
// deploy has finished would fail on every query that needs the new columns. Stop before it asks
// or writes anything. `--status` only reads, so it says so in a line and carries on.
const { error, warning } = describeMigrationCheck(await checkMigrations(DATABASE_URL))

if (warning !== undefined) {
  console.warn(warning)
}

if (error !== undefined) {
  if (values.status) {
    console.warn(error)
  } else {
    console.error(error)
    process.exit(1)
  }
}

process.exitCode = values.tables
  ? await runTablesImport(DATABASE_URL, positionals[0])
  : values['squad-list']
    ? await runSquadList(DATABASE_URL, { names: values.names === true, yes: values.yes === true })
    : values['staff-list']
      ? await runStaffList(DATABASE_URL, { names: values.names === true, yes: values.yes === true })
      : fromSeason
        ? await runSeasonsImport(DATABASE_URL, positionals[0])
        : values.season
          ? await runSeasonImport(DATABASE_URL, positionals[0])
          : fromSquad
            ? await runSquadsImport(DATABASE_URL, positionals[0])
            : values.squad
              ? await runSquadImport(DATABASE_URL, positionals[0])
              : values.changes
                ? await runChangesCommand(DATABASE_URL, positionals)
                : values.status
                  ? await showStatus(DATABASE_URL)
                  : values.completeness
                    ? await runCompletenessCommand(DATABASE_URL)
                    : values['country-facts']
                      ? await runCountryFactsCommand(DATABASE_URL)
                      : values['daily-report']
                        ? await runDailyReportCommand(DATABASE_URL)
                        : values['fill-stadiums']
                          ? await runFillStadiumsCommand(DATABASE_URL)
                          : values.stadiums
                            ? await runStadiumsCommand(DATABASE_URL)
                            : values['club-numbers']
                              ? await runClubNumbersCommand(DATABASE_URL)
                              : values['item-clubs']
                                ? await runItemClubsCommand(DATABASE_URL)
                                : values['match-assists']
                                  ? await runMatchAssistsImport(DATABASE_URL, { dryRun: values['dry-run'] === true })
                                  : values['match-records']
                                    ? await runMatchRecordsImport(DATABASE_URL, { dryRun: values['dry-run'] === true })
                                    : values['match-statistics']
                                      ? await runMatchStatisticsImport(DATABASE_URL, {
                                          dryRun: values['dry-run'] === true,
                                        })
                                      : values['old-site']
                                        ? values.report
                                          ? await runOldSiteReport(DATABASE_URL, {
                                              bookDetails: values['book-details'] === true,
                                            })
                                          : await runOldSiteImport(DATABASE_URL, {
                                              bookDetails: values['book-details'] === true,
                                              bookList: values['book-list'] === true,
                                              dryRun: values['dry-run'] === true,
                                            })
                                        : values['remove-centenary-book']
                                          ? await runRemoveCentenaryBook(DATABASE_URL, {
                                              season: positionals[0],
                                              yes: values.yes === true,
                                            })
                                          : await runImport(
                                              DATABASE_URL,
                                              values['no-wikipedia'] ? { wikipediaOrigin: null } : {},
                                            )
