// Runs one part of the tests in CI (the job "test" in .github/workflows/ci.yml), so that the
// parts run next to each other, each on a runner of its own. `pnpm test` on a computer doesn't
// use this: it runs everything in one go.
//
//   node scripts/ci-test.js <site|db|importer|rest>
//
// The parts: the site, `@fansite/db` and the importer each have one of their own. "rest" takes
// every other package of the workspace that has a script `test`, so a new package is tested
// without a change here, and the tests in the root (`scripts/*.test.js` and the two beside
// `package.json`).
//
// A part fails when a command fails, and also when a command ran no test: pnpm answers a
// filter that matches nothing, and `node --test` a pattern that matches no file, with exit
// code 0. So every command must report at least one passed test.
//
// What decides something is a function without side effects, exported for the tests.
import { execFileSync, spawn } from 'node:child_process'
import { readFileSync, realpathSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { stripVTControlCharacters } from 'node:util'

/** The packages that are a part of their own. */
export const ownParts = { db: '@fansite/db', importer: '@fansite/importer', site: '@fansite/site' }

export const partNames = [...Object.keys(ownParts), 'rest']

/** The tests in the root, as the script `test` in the root `package.json` runs them. */
export const rootTests = ['baseline.test.js', 'scripts/*.test.js', 'templates.test.js']

/**
 * Gives the commands of a part, each as `[name, command, ...args]`. `packages` are the names
 * of the packages of the workspace that have a script `test`, without the root.
 */
export function commandsOf(part, packages) {
  if (!partNames.includes(part)) {
    throw new Error(`Onbekend deel "${part}", kies uit ${partNames.join(', ')}`)
  }

  const run = (name) => [name, 'pnpm', '--filter', name, 'run', 'test']

  if (part !== 'rest') {
    const name = ownParts[part]

    if (!packages.includes(name)) {
      throw new Error(`Het pakket ${name} van het deel "${part}" heeft geen script "test" of bestaat niet`)
    }

    return [run(name)]
  }

  const others = packages.filter((name) => !Object.values(ownParts).includes(name)).map(run)

  return [...others, ['de tests in de hoofdmap', 'node', '--test', ...rootTests]]
}

/**
 * Counts the passed tests in the output of a command: the summary line of Vitest
 * ("Tests  12 passed (12)") and that of `node --test` ("ℹ pass 12"). A command can print both.
 */
export function passedTests(output) {
  const lines = stripVTControlCharacters(output).split('\n')
  const counts = lines.map(
    (line) => /^\s*Tests\s.*?(\d+) passed/.exec(line)?.[1] ?? /^(?:ℹ|#) pass (\d+)\s*$/.exec(line)?.[1],
  )

  return counts.reduce((sum, count) => sum + Number(count ?? 0), 0)
}

/** Gives the names of the packages of the workspace, without the root, that have a `test`. */
export function testedPackages() {
  const root = resolve(import.meta.dirname, '..')
  const list = JSON.parse(
    execFileSync('pnpm', ['-r', 'list', '--depth', '-1', '--json'], { cwd: root, encoding: 'utf8' }),
  )

  return list
    .filter(({ path }) => resolve(path) !== root)
    .filter(({ path }) => JSON.parse(readFileSync(join(path, 'package.json'), 'utf8')).scripts?.test !== undefined)
    .map(({ name }) => name)
}

async function main(part) {
  const problems = []

  for (const [name, ...command] of commandsOf(part, testedPackages())) {
    const { code, passed } = await run(command)

    if (code !== 0) {
      problems.push(`${name}: mislukt (exitcode ${code})`)
    } else if (passed === 0) {
      problems.push(`${name}: er is geen test gedraaid`)
    } else {
      console.log(`${name}: ${passed} tests geslaagd`)
    }
  }

  if (problems.length > 0) {
    console.error(`Dit deel van de tests is niet geslaagd:\n${problems.map((problem) => `- ${problem}`).join('\n')}`)
    process.exitCode = 1
  }
}

/** Runs a command, prints what it prints and gives its exit code and the passed tests. */
function run([command, ...args]) {
  return new Promise((done, fail) => {
    const chunks = []
    const child = spawn(command, args, { stdio: ['inherit', 'pipe', 'inherit'] })

    child.stdout.on('data', (chunk) => {
      chunks.push(chunk)
      process.stdout.write(chunk)
    })
    child.on('error', fail)
    child.on('close', (code) => done({ code, passed: passedTests(Buffer.concat(chunks).toString('utf8')) }))
  })
}

// `import.meta.main` only exists from Node 24.2, and engines allows 24.0 and 24.1 too, so
// compare the paths ourselves.
if (process.argv[1] !== undefined && realpathSync(process.argv[1]) === import.meta.filename) {
  await main(process.argv[2])
}
