// The checks of a deploy that run before anything connects to the host. A wrong path could wipe
// acceptance or the forum with `rsync --delete`, so they are code with tests and not only lines
// in a workflow.
//
//   node scripts/deploy-guard.js ref       production only: is this a release tag on main?
//   node scripts/deploy-guard.js secrets   are the secrets there, and do the paths fit?
//   node scripts/deploy-guard.js import    may an import start on this environment from here?
//
// All read only environment variables: a tag name or a secret never reaches the text of a
// command. `ref` reads GITHUB_REF and needs the whole history of the repository. `secrets`
// reads ENVIRONMENT (the name of the GitHub environment), GUIDE (the page that explains it),
// WHAT (`Deploy` or `Import`, for the titles) and the secrets, and writes `ready=true` or
// `ready=false` to GITHUB_OUTPUT. `import` reads ENVIRONMENT, and for production also what
// `ref` reads, GITHUB_REPOSITORY and GH_TOKEN. Nothing here prints a value of a secret: the log
// is public. Dependency-free.
import { spawnSync } from 'node:child_process'
import { appendFileSync, readFileSync, realpathSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

/** The secrets a deploy can't do without. DOCUMENT_ROOT may be left out. */
export const requiredSecrets = ['DEPLOY_PATH', 'SSH_HOST', 'SSH_KNOWN_HOSTS', 'SSH_PRIVATE_KEY', 'SSH_USER']

// A folder name that doesn't start with a dot, so `.` and `..` are no names.
const name = String.raw`[A-Za-z0-9_-][A-Za-z0-9._-]*`
// Folders that the web server publishes. DirectAdmin makes private_html a link to public_html.
const publicFolders = ['public_html', 'private_html']

/**
 * Whether an import may start. Acceptance takes every ref that its environment allows.
 * Production takes a release tag only, and no import while a deploy to production runs or
 * waits: GitHub keeps one waiting run for each concurrency group, so a newer import would take
 * the place of a waiting deploy. Returns the lines for the log and the exit code.
 */
export function checkImport(env, { cwd = process.cwd() } = {}) {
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

  const { problem, version } = release(env, cwd)

  if (problem !== undefined) {
    return refuse(`${problem} Choose the tag that is on production under "Use workflow from".`)
  }

  const runs = spawnSync(
    'gh',
    [
      'api',
      `repos/${env['GITHUB_REPOSITORY']}/actions/workflows/production.yml/runs?per_page=100`,
      '--jq',
      '.workflow_runs[] | select(.status != "completed") | .html_url',
    ],
    { encoding: 'utf8', env },
  )

  if (runs.status !== 0) {
    return refuse('GitHub did not say whether a deploy to production is running. Start the import again.')
  }

  if (runs.stdout.trim() !== '') {
    return refuse('a deploy to production is running or waiting. Start the import again when it has finished.')
  }

  return { code: 0, lines: [`Version ${version} is a release on main, and no deploy is running.`] }
}

/** Checks the ref of this run against main and package.json. Returns the lines and the code. */
export function checkRef(env, { cwd = process.cwd() } = {}) {
  const { problem, version } = release(env, cwd)

  return problem === undefined
    ? { code: 0, lines: [`Version ${version} is a release on main.`] }
    : {
        code: 1,
        lines: [`::error title=Deploy refused::${problem} Nothing was built or copied. See docs/productie.md.`],
      }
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

/** Why the paths of a deploy to `environment` are refused, or undefined when they are fine. */
export function pathProblem({ deployPath, documentRoot, environment }) {
  if (environment === 'acceptatie') {
    // As before #33: only the document root is checked, and only when it is set.
    const root = /^\/[A-Za-z0-9._/-]+\/domains\/acc\.sc\.heerenveen\.org\/public_html$/

    return documentRoot && (!root.test(documentRoot) || documentRoot.includes('..'))
      ? 'DOCUMENT_ROOT in the environment acceptatie is not the document root of acc.sc.heerenveen.org (an absolute path that ends in /domains/acc.sc.heerenveen.org/public_html).'
      : undefined
  }

  if (environment !== 'productie') {
    return 'there is no environment with this name.'
  }

  if (!isInProduction(deployPath ?? '') || deployPath.split('/').some((part) => publicFolders.includes(part))) {
    return 'DEPLOY_PATH in the environment productie must be an absolute path inside /domains/sc.heerenveen.org/, outside public_html, without a slash at the end.'
  }

  // Nothing may come between the folder of the domain and public_html.
  const root = /^\/[A-Za-z0-9._/-]+\/domains\/sc\.heerenveen\.org\/public_html$/

  if (documentRoot && !(isInProduction(documentRoot) && root.test(documentRoot))) {
    return 'DOCUMENT_ROOT in the environment productie is not the document root of sc.heerenveen.org (an absolute path that ends in /domains/sc.heerenveen.org/public_html).'
  }

  return undefined
}

/**
 * Why `ref` is no release of this code, or undefined when it is one. `version` is the version
 * in package.json, and `onMain` says whether the commit of the tag is part of main.
 */
export function refProblem({ onMain, ref, version }) {
  const tagged = /^refs\/tags\/v((?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*))$/.exec(ref ?? '')?.[1]

  if (tagged === undefined) {
    return 'only a tag vX.Y.Z goes to production.'
  }

  if (!onMain) {
    return 'the tag is not on main.'
  }

  if (tagged !== version) {
    return `the tag is version ${tagged}, and package.json says ${version}.`
  }

  return undefined
}

/**
 * Whether `path` is an absolute path to something inside /domains/sc.heerenveen.org/, the
 * folder of production. No trailing slash, no double slash, no `.` or `..`, and no other
 * folder called domains above it.
 */
function isInProduction(path) {
  const inside = new RegExp(String.raw`^(?:/${name})*/domains/sc\.heerenveen\.org(?:/${name})+$`)

  return inside.test(path) && path.split('/').filter((part) => part === 'domains').length === 1
}

/** The version of this checkout, and why the ref of this run is no release of it. */
function release(env, cwd) {
  const onMain =
    spawnSync('git', ['merge-base', '--is-ancestor', 'HEAD', 'refs/remotes/origin/main'], { cwd }).status === 0
  const { version } = JSON.parse(readFileSync(`${cwd}/package.json`, 'utf8'))

  return { problem: refProblem({ onMain, ref: env['GITHUB_REF'], version }), version }
}

if (process.argv[1] !== undefined && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [command, ...rest] = process.argv.slice(2)
  const checks = { import: checkImport, ref: checkRef, secrets: checkSecrets }

  if (!Object.hasOwn(checks, command ?? '') || rest.length > 0) {
    console.error('Usage: node scripts/deploy-guard.js import|ref|secrets')
    process.exit(2)
  }

  const { code, lines, ready } = checks[command](process.env)

  for (const line of lines) {
    console.log(line)
  }

  if (ready !== undefined && code === 0) {
    appendFileSync(process.env['GITHUB_OUTPUT'], `ready=${ready}\n`)
  }

  process.exitCode = code
}
