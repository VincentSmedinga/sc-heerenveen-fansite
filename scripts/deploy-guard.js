// The checks of a deploy that run before anything connects to the host. A wrong path could wipe
// acceptance or the forum with `rsync --delete` or the swap of the folders, so they are code
// with tests and not only lines in a workflow.
//
//   node scripts/deploy-guard.js target    production only: which commit of main goes now?
//   node scripts/deploy-guard.js newer     an automatic deploy: is this older than the host's?
//   node scripts/deploy-guard.js secrets   are the secrets there, and do the paths fit?
//   node scripts/deploy-guard.js import    may an import start on this environment from here?
//
// All read only environment variables: a typed commit or a secret never reaches the text of a
// command. `target` reads EVENT (the event of the run), TRIGGER_COMMIT (the commit of the run
// that started it), TRIGGER_WORKFLOW (its workflow), FOUND_COMMIT (in the deploy job, the
// commit of the first job), COMMIT (typed by hand), PAUSE (the variable PRODUCTIE_DEPLOYS),
// GITHUB_REPOSITORY and GH_TOKEN, and writes `commit=<sha>`, empty when nothing goes, to
// GITHUB_OUTPUT. It and `newer` need the whole history of the repository. `newer` reads
// HOST_RELEASE, the file `.release` of the app on the host. `secrets` reads ENVIRONMENT (the
// name of the GitHub environment), GUIDE (the page that explains it), WHAT (`Deploy` or
// `Import`, for the titles) and the secrets, and writes `ready=true` or `ready=false`.
// `import` reads ENVIRONMENT, and for production also GITHUB_REF, GITHUB_REPOSITORY and
// GH_TOKEN. Nothing here prints a value of a secret: the log is public. Dependency-free.
import { spawnSync } from 'node:child_process'
import { appendFileSync, realpathSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

/** The secrets a deploy can't do without. DOCUMENT_ROOT may be left out. */
export const requiredSecrets = ['DEPLOY_PATH', 'SSH_HOST', 'SSH_KNOWN_HOSTS', 'SSH_PRIVATE_KEY', 'SSH_USER']

// A folder name that doesn't start with a dot, so `.` and `..` are no names.
const name = String.raw`[A-Za-z0-9_-][A-Za-z0-9._-]*`
// Folders that the web server publishes. DirectAdmin makes private_html a link to public_html.
const publicFolders = ['public_html', 'private_html']
// The domain of each environment.
const domains = { acceptatie: 'acc.sc.heerenveen.org', productie: 'sc.heerenveen.org' }
/** The workflows that must both succeed for a commit of main before it goes to production. */
export const gates = ['acceptance.yml', 'ci.yml']
/** The GitHub environment that makes an import on production wait for the owner. */
export const importEnvironment = 'productie-import'

/**
 * Whether an import may start. Acceptance takes every ref that its environment allows.
 * Production takes `main` only, and no import while a deploy to production runs or waits. It
 * also wants the environment of the approval to have a required reviewer: GitHub makes an
 * environment without one as soon as a workflow names it. Returns the lines and the exit code.
 */
export function checkImport(env) {
  const refuse = (problem) => ({
    code: 1,
    lines: [`::error title=Import refused::${problem} Nothing was imported. See docs/productie.md.`],
  })

  if (env['ENVIRONMENT'] === 'acceptatie') {
    return { code: 0, lines: [] }
  }

  if (env['ENVIRONMENT'] !== 'productie') {
    return refuse('there is no environment with this name.')
  }

  if (env['GITHUB_REF'] !== 'refs/heads/main') {
    return refuse('an import on production starts from main. Choose main under "Use workflow from".')
  }

  const reviewers = gh(
    env,
    `repos/${env['GITHUB_REPOSITORY']}/environments/${importEnvironment}`,
    '[.protection_rules[] | select(.type == "required_reviewers")] | length',
  )

  if (reviewers === undefined || !(Number(reviewers) > 0)) {
    return refuse(`the environment ${importEnvironment} has no required reviewer, or GitHub did not say.`)
  }

  const runs = gh(
    env,
    `repos/${env['GITHUB_REPOSITORY']}/actions/workflows/production.yml/runs?per_page=100`,
    '.workflow_runs[] | select(.status != "completed") | .html_url',
  )

  if (runs === undefined) {
    return refuse('GitHub did not say whether a deploy to production is running. Start the import again.')
  }

  if (runs !== '') {
    return refuse('a deploy to production is running or waiting. Start the import again when it has finished.')
  }

  return { code: 0, lines: ['No deploy to production is running.'] }
}

/**
 * Whether the checkout is older than what is on the host, which an automatic deploy never puts
 * there. `HOST_RELEASE` is `<commit>-<run>-<attempt>`, as the deploy writes it, or empty.
 */
export function checkNewer(env, { cwd = process.cwd() } = {}) {
  const refuse = (problem) => ({
    code: 1,
    lines: [`::error title=Deploy refused::${problem} Nothing on the host was changed. See docs/productie.md.`],
  })
  const release = (env['HOST_RELEASE'] ?? '').trim()

  if (release === '') {
    return { code: 0, lines: ['The host does not say which version it has.'] }
  }

  const live = /^([0-9a-f]{40})-\d+-\d+$/.exec(release)?.[1]
  const head = spawnSync('git', ['rev-parse', 'HEAD'], { cwd, encoding: 'utf8' }).stdout?.trim()

  if (live === head) {
    return { code: 0, lines: ['The host already has this commit.'] }
  }

  // 0: the checkout is part of the history of the live commit, so it is older. 1: it is not.
  const older =
    live === undefined ? undefined : spawnSync('git', ['merge-base', '--is-ancestor', 'HEAD', live], { cwd }).status

  if (older === 1) {
    return { code: 0, lines: ['This commit is newer than the one on the host.'] }
  }

  return refuse(
    older === 0 ? 'production has a newer commit than this one.' : 'the version on the host is not known here.',
  )
}

/**
 * Checks the secrets of a deploy or an import. Returns the lines for the log, whether the run
 * may connect to the host (`ready`) and the exit code: a missing secret skips that and stays
 * green, a wrong path stops the run.
 */
export function checkSecrets(env) {
  const { ENVIRONMENT: environment, GUIDE: guide, WHAT: what = 'Deploy' } = env
  const missing = requiredSecrets.find((secret) => !env[secret])

  if (missing !== undefined) {
    return {
      code: 0,
      lines: [`::notice title=${what} skipped::${missing} is not set in the environment ${environment}. See ${guide}.`],
      ready: false,
    }
  }

  const problem = pathProblem({ deployPath: env['DEPLOY_PATH'], documentRoot: env['DOCUMENT_ROOT'], environment })

  return problem === undefined
    ? { code: 0, lines: [], ready: true }
    : { code: 1, lines: [`::error title=${what} stopped::${problem} See ${guide}.`], ready: false }
}

/**
 * Which commit of main a run of Production puts there. It returns the lines, the exit code and
 * `commit`, which is empty when nothing goes. The lines hold what GitHub answered.
 *
 * The first job of an automatic run takes the commit that started it, once the other workflow
 * has passed it too, so the first of the two to finish does nothing. The event says that the
 * workflow in `TRIGGER_WORKFLOW` passed. When GitHub lists no run of the other one, the answer
 * is wrong, and the run stops red: every push to main starts both.
 *
 * The deploy job gets the commit of the first job in `FOUND_COMMIT`. It takes that one, or a
 * newer one that passed, also when GitHub no longer names it. So it names a commit there,
 * unless the deploys are off or it stops red.
 *
 * A run by hand takes the typed commit, or the newest one that passed without it, also while
 * the automatic deploys are off.
 */
export function checkTarget(env, { cwd = process.cwd() } = {}) {
  const log = []
  const stop = (line, code = 0) => ({ code, commit: '', lines: [...log, line] })
  const refuse = (problem) =>
    stop(`::error title=Deploy refused::${problem} Nothing was built or copied. See docs/productie.md.`, 1)
  const skip = (reason) => stop(`::notice title=Nothing deployed::${reason}`)
  const take = (commit, why) => ({ code: 0, commit, lines: [...log, `Commit ${commit} ${why}`] })
  const automatic = env['EVENT'] !== 'workflow_dispatch'
  const pause = env['PAUSE'] ?? ''

  if (automatic && pause === 'uit') {
    return skip('PRODUCTIE_DEPLOYS is uit, so no commit goes to production by itself.')
  }

  if (automatic && pause !== '' && pause !== 'aan') {
    return refuse('the variable PRODUCTIE_DEPLOYS must be aan or uit.')
  }

  const history = spawnSync('git', ['rev-list', 'refs/remotes/origin/main'], {
    cwd,
    encoding: 'utf8',
    maxBuffer: 2 ** 26,
  })

  if (history.status !== 0) {
    return refuse('git did not list the commits of main.')
  }

  const main = history.stdout.split('\n').filter(Boolean)
  const typed = env['COMMIT'] ?? ''
  const found = env['FOUND_COMMIT'] ?? ''

  if (found !== '') {
    if (!main.includes(found)) {
      return refuse(`the commit ${found} of the first job is not on main.`)
    }

    if (!automatic && typed !== '') {
      return take(found, 'is the typed commit, which the first job checked.')
    }

    const passed = passedByAll(env, log)
    const commit = main.find((sha) => sha === found || passed?.has(sha))

    return commit === found
      ? take(found, 'is the one the first job found.')
      : take(commit, `passed the checks and is newer than ${found}, which the first job found.`)
  }

  if (!automatic && typed !== '') {
    const commit = /^[0-9a-f]{7,40}$/.test(typed) ? main.filter((sha) => sha.startsWith(typed)) : []

    if (commit.length !== 1) {
      return refuse('this is not one commit on main. Give its SHA, at least 7 characters.')
    }

    for (const workflow of gates) {
      const runs = askRuns(env, log, workflow, commit[0])

      if (runs === undefined) {
        return refuse('GitHub did not say whether the checks of this commit passed.')
      }

      if (!runs.some(succeeded)) {
        return refuse('acceptance and CI have not both succeeded for this commit on main.')
      }
    }

    return take(commit[0], 'is on main and passed the checks.')
  }

  const passed = passedByAll(env, log)

  if (passed === undefined) {
    return refuse('GitHub did not say which commits passed the checks.')
  }

  // Without a trigger this is a run by hand.
  const trigger = env['TRIGGER_COMMIT'] ?? ''

  if (trigger === '') {
    const newest = main.find((sha) => passed.has(sha))

    return newest === undefined
      ? refuse('GitHub names no commit of main that passed both acceptance and CI. Run the workflow again.')
      : take(newest, 'is the newest that passed the checks.')
  }

  if (!main.includes(trigger)) {
    return refuse('the commit that started this run is not on main.')
  }

  // A workflow_run names its workflow as a path, such as .github/workflows/ci.yml.
  const triggered = (env['TRIGGER_WORKFLOW'] ?? '').split('@')[0].split('/').at(-1)

  for (const workflow of gates) {
    if (workflow === triggered || passed.has(trigger)) {
      continue
    }

    const runs = askRuns(env, log, workflow, trigger)

    if (runs === undefined) {
      return refuse(`GitHub did not say whether ${workflow} passed. Run the workflow again when it has.`)
    }

    if (runs.length === 0) {
      return refuse(
        `GitHub lists no run of ${workflow} for ${trigger}, though every push to main starts one. Run the workflow again when acceptance and CI have passed.`,
      )
    }

    if (!runs.some(succeeded)) {
      return skip('Acceptance and CI have not both succeeded for this commit (yet).')
    }
  }

  // An older run has had its turn when a newer commit passed.
  if (main.slice(0, main.indexOf(trigger)).some((sha) => passed.has(sha))) {
    return skip('A newer commit on main has passed the checks, and its own run deploys it.')
  }

  return take(trigger, 'is the newest that passed the checks.')
}

/** Why the paths of a deploy to `environment` are refused, or undefined when they are fine. */
export function pathProblem({ deployPath, documentRoot, environment }) {
  if (environment !== 'productie' && environment !== 'acceptatie') {
    return 'there is no environment with this name.'
  }

  const domain = domains[environment]

  // The deploy makes folders beside DEPLOY_PATH, and removes and renames them, so it must be
  // a folder of its own inside the folder of the domain.
  if (!isInDomain(deployPath ?? '', domain) || deployPath.split('/').some((part) => publicFolders.includes(part))) {
    return `DEPLOY_PATH in the environment ${environment} must be an absolute path inside /domains/${domain}/, outside public_html, without a slash at the end.`
  }

  // Nothing may come between the folder of the domain and public_html.
  const root = new RegExp(String.raw`^/[A-Za-z0-9._/-]+/domains/${domain.replaceAll('.', String.raw`\.`)}/public_html$`)

  if (documentRoot && (!root.test(documentRoot) || documentRoot.includes('..') || !isInDomain(documentRoot, domain))) {
    return `DOCUMENT_ROOT in the environment ${environment} is not the document root of ${domain} (an absolute path that ends in /domains/${domain}/public_html).`
  }

  return undefined
}

/** What `gh api` answers to a path with a filter, or undefined when it fails. */
function gh(env, path, filter) {
  const result = spawnSync('gh', ['api', path, '--jq', filter], { encoding: 'utf8', env })

  return result.status === 0 ? result.stdout.trim() : undefined
}

/**
 * Whether `path` is an absolute path to something inside /domains/<domain>/. No trailing
 * slash, no double slash, no `.` or `..`, and no other folder called domains above it.
 */
function isInDomain(path, domain) {
  const escaped = domain.replaceAll('.', String.raw`\.`)
  const inside = new RegExp(String.raw`^(?:/${name})*/domains/${escaped}(?:/${name})+$`)

  return inside.test(path) && path.split('/').filter((part) => part === 'domains').length === 1
}

const succeeded = (run) => run.conclusion === 'success'

/**
 * The runs of `workflow` on main, or undefined when GitHub does not say. Runs of pull requests
 * and of forks don't count. With `commit` it asks for every run of that commit, however old;
 * without, for the last 100 successful ones. It adds to `log` what GitHub answered, so a wrong
 * answer can be recognised afterwards: the log holds no secret.
 */
function askRuns(env, log, workflow, commit) {
  const repository = env['GITHUB_REPOSITORY']
  const filter = `"total \\(.total_count)", (.workflow_runs[] | select((.event == "push" or .event == "workflow_dispatch") and .head_repository.full_name == "${repository}") | "\\(.head_sha) \\(.status) \\(.conclusion)")`
  const query = `branch=main&per_page=100&${commit === undefined ? 'status=success' : `head_sha=${commit}`}`
  const what = commit === undefined ? 'successful runs on main' : `runs of ${commit}`
  const answer = gh(env, `repos/${repository}/actions/workflows/${workflow}/runs?${query}`, filter)

  if (answer === undefined) {
    log.push(`GitHub gave no answer about the ${what} of ${workflow}.`)

    return undefined
  }

  const [total = '', ...rows] = answer.split('\n').filter(Boolean)
  const runs = rows.map((row) => {
    const [sha, status, conclusion] = row.split(' ')

    return { conclusion, sha, status }
  })
  const newest = runs.slice(0, 5).map(({ conclusion, sha, status }) => `${sha.slice(0, 9)} ${status} ${conclusion}`)

  log.push(
    `GitHub answered about the ${what} of ${workflow}: ${total || 'nothing'}, ${runs.length} of push or by hand${runs.length > 0 ? `, first ${newest.join(', ')}` : ''}.`,
  )

  return runs
}

/**
 * The commits for which every workflow in `gates` has a success among its last 100, or
 * undefined when GitHub does not say. It asks every workflow, so the log holds every answer.
 */
function passedByAll(env, log) {
  const answers = gates.map((workflow) => askRuns(env, log, workflow))

  if (answers.includes(undefined)) {
    return undefined
  }

  const [first, ...others] = answers.map((runs) => new Set(runs.filter(succeeded).map(({ sha }) => sha)))

  return new Set([...first].filter((sha) => others.every((commits) => commits.has(sha))))
}

if (process.argv[1] !== undefined && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [command, ...rest] = process.argv.slice(2)
  const checks = {
    import: checkImport,
    newer: checkNewer,
    secrets: checkSecrets,
    target: checkTarget,
  }

  if (!Object.hasOwn(checks, command ?? '') || rest.length > 0) {
    console.error('Usage: node scripts/deploy-guard.js import|newer|secrets|target')
    process.exit(2)
  }

  const { code, commit, lines, ready } = checks[command](process.env)

  for (const line of lines) {
    console.log(line)
  }

  if (ready !== undefined && code === 0) {
    appendFileSync(process.env['GITHUB_OUTPUT'], `ready=${ready}\n`)
  }

  if (commit !== undefined && code === 0) {
    appendFileSync(process.env['GITHUB_OUTPUT'], `commit=${commit}\n`)
  }

  process.exitCode = code
}
