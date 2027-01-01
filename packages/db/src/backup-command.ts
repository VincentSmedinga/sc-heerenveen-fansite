// The commands that back up the database and put a dump back, `pnpm db:backup` and `pnpm
// db:restore`, and on the host the file that `assemble` makes of this one (see
// docs/back-ups.md). It runs as soon as it loads, like the import command. It reads
// DATABASE_URL and BACKUP_FOLDER from the environment, so on the host cron starts it with the
// same file as the importer. A nightly backup (BACKUP_NIGHTLY=1) that keeps failing is mailed
// to ALERT_MAIL_TO (see alerts.ts). `export` is the third command: it writes a dump without
// personal data to the standard output, for `pnpm db:pull-acceptance` on the owner's computer
// (see export-plan.ts).
import { recordBackupRun } from './alerts.ts'
import { runBackupCommand } from './backup.ts'

process.exitCode = await runBackupCommand(process.argv.slice(2), process.env, new Date(), (outcome) =>
  recordBackupRun(outcome),
)
