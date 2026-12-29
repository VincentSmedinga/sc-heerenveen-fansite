// The check on the trial run of the importer in a deploy (.github/actions/deploy). The importer
// counts a failed clean-up or mail as a warning and goes on, which is right on the host. In the
// trial run the database is empty and new, so such a failure is a fault in the code or in the
// settings, and the deploy turns red before anything is copied (#2861).
//
//   node scripts/check-trial-import.js <file with the output of the importer>
//
// A warning about something of another site, such as Wikipedia that doesn't answer, passes.
// Dependency-free.
import { readFileSync, realpathSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

/** How the lines of the importer start when one of its own steps didn't work. */
export const failureStarts = [
  'Supporter accounts: warning',
  'Reader messages: warning',
  'Reminders: warning',
  'Uitblinker: warning',
  'Doubtful mail: warning',
  'Irrelevant items: warning',
]

/**
 * The lines of the output that say a step didn't work. An error of `parseEnv` goes on in lines
 * that start with "- ", one for each variable, so those stay with their line.
 */
export function failures(output) {
  const found = []
  let open = false

  for (const line of output.split(/\r?\n/u)) {
    if (failureStarts.some((start) => line.startsWith(start))) {
      found.push(line)
      open = true
    } else if (open && line.startsWith('- ')) {
      found[found.length - 1] += `\n${line}`
    } else {
      open = false
    }
  }

  return found
}

/** A message of a workflow command is one line, with these characters escaped. */
function escape(message) {
  return message.replaceAll('%', '%25').replaceAll('\r', '%0D').replaceAll('\n', '%0A')
}

function main([file]) {
  if (file === undefined) {
    throw new Error('Usage: node scripts/check-trial-import.js <file with the output of the importer>')
  }

  const found = failures(readFileSync(file, 'utf8'))

  for (const failure of found) {
    console.log(`::error title=Trial run of the import::${escape(failure)}`)
  }
  process.exitCode = found.length === 0 ? 0 : 1
}

if (process.argv[1] !== undefined && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2))
}
