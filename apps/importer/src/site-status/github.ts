// What GitHub says about the site for Site › Stand (issue 3065): the version that runs against
// `main`, the checks, the deploys and the open pull requests. A run asks for as little as it
// can: what can't change, such as the version of a commit, comes from the value that is stored.
import { githubSchema, type GitHubValue, repository } from '@fansite/db/site-status'
import { readGitHubToken } from '@fansite/shared/report-env'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import * as z from 'zod'

import type { StatusContext, StatusReader } from './reader.ts'

import { askGitHub, isFresh } from '../github.ts'

// The importer is bundled as `apps/importer/import.mjs` in the folder of the app.
const appFolder = () => path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')

/** The commit in the file `.release`, which the deploy writes as `<commit>-<run>-<attempt>`. */
async function runningCommit(folder: string) {
  const release = await readFile(path.join(folder, '.release'), 'utf8').catch(() => '')

  return /^[\da-f]{40}(?=-)/u.exec(release)?.[0]
}

const runsSchema = z.object({
  workflow_runs: z.array(
    z.object({
      conclusion: z.string().nullable(),
      event: z.string(),
      id: z.number(),
      path: z.string(),
      run_attempt: z.number(),
      status: z.string(),
      updated_at: z.iso.datetime(),
    }),
  ),
})

type Run = z.infer<typeof runsSchema>['workflow_runs'][number]

const jobsSchema = z.object({ jobs: z.array(z.object({ conclusion: z.string().nullable(), name: z.string() })) })

const failures = new Set(['failure', 'startup_failure', 'timed_out'])

/** Passed or failed, or nothing for a run that was cancelled or skipped. */
const resultOf = ({ conclusion }: Run) =>
  conclusion === 'success' ? 'passed' : failures.has(conclusion ?? '') ? 'failed' : undefined

/** The runs of one workflow, the newest first. A run of a pull request says nothing of main. */
const runsOf = (runs: readonly Run[], workflow: string) =>
  runs.filter(({ event, path: file }) => file === `.github/workflows/${workflow}` && event !== 'pull_request')

type Deploy = GitHubValue['deploys']['production']

const keyOf = ({ id, run_attempt: attempt }: Run) => `${id}-${attempt}`

/** The newest finished deploy. When there is none in the list, what was known stays. */
function deployOf(runs: readonly Run[], previous: Deploy): Deploy {
  for (const run of runs) {
    const state = run.status === 'completed' ? resultOf(run) : undefined

    if (state !== undefined) return { at: run.updated_at, seen: keyOf(run), state }
  }

  return previous
}

/** The most runs of Production of which the jobs are asked for in one go. */
const mostJobCalls = 5

function checksOf(runs: readonly Run[], previous: GitHubValue['checks']): GitHubValue['checks'] {
  for (const run of runs) {
    if (run.status !== 'completed') return 'running'

    const result = resultOf(run)

    if (result !== undefined) return result
  }

  return previous
}

/**
 * Production starts a run for each finished check, and most of them deploy nothing and succeed.
 * So a success only counts when its job of the deploy ran.
 */
async function productionOf(token: string | undefined, runs: readonly Run[], previous: Deploy) {
  let calls = 0
  let newest: string | undefined

  for (const run of runs) {
    const key = keyOf(run)
    const result = run.status === 'completed' ? resultOf(run) : undefined

    if (result === undefined) continue
    if (key === previous?.seen) break

    newest ??= key

    if (result === 'passed') {
      // The runs behind these are not looked at, so nothing new counts as seen.
      if (calls++ === mostJobCalls) return previous

      const { jobs } = await askGitHub(token, `actions/runs/${run.id}/jobs`, jobsSchema)

      if (!jobs.some(({ conclusion, name }) => name === 'Deploy to production' && conclusion === 'success')) {
        continue
      }
    }

    return { at: run.updated_at, seen: newest, state: result }
  }

  return previous && { ...previous, seen: newest ?? previous.seen }
}

const packageSchema = z.object({ version: z.string() })
const commitSchema = z.object({ sha: z.string() })
const compareSchema = z.object({ ahead_by: z.number() })

const pullsSchema = z.array(
  z.object({
    body: z.string().nullable(),
    head: z.object({ ref: z.string(), repo: z.object({ full_name: z.string() }).nullable() }),
    number: z.number(),
    title: z.string(),
    user: z.object({ login: z.string() }).nullable(),
  }),
)

export async function readGitHubValue({ env, failed, host, now, previous }: StatusContext): Promise<GitHubValue> {
  const token = readGitHubToken(env)
  const stored = githubSchema.safeParse(previous).data
  const running = await runningCommit(host.app ?? appFolder())

  // A new version on the host is asked about at once.
  if (stored && running === stored.running?.sha && isFresh(token, failed, stored.checkedAt, now)) {
    return stored
  }

  const main = await askGitHub(token, 'commits/main', commitSchema)

  const versionOf = async (sha: string) => {
    const known = [stored?.main, stored?.running].find((commit) => commit?.sha === sha)

    if (known) return known.version

    const manifest = await askGitHub(
      token,
      `contents/package.json?ref=${sha}`,
      packageSchema,
      'application/vnd.github.raw+json',
    )

    return manifest.version
  }

  const behindOf = async (sha: string) => {
    if (sha === main.sha) return 0
    if (stored?.running?.sha === sha && stored.main.sha === main.sha) return stored.running.behind

    return (await askGitHub(token, `compare/${sha}...${main.sha}?per_page=1`, compareSchema)).ahead_by
  }

  const version = await versionOf(main.sha)
  const { workflow_runs: runs } = await askGitHub(token, 'actions/runs?branch=main&per_page=100', runsSchema)
  const pulls = await askGitHub(token, 'pulls?state=open&per_page=100', pullsSchema)

  return githubSchema.parse({
    checkedAt: now.toISOString(),
    checks: checksOf(runsOf(runs, 'ci.yml'), stored?.checks ?? null),
    deploys: {
      acceptance: deployOf(runsOf(runs, 'acceptance.yml'), stored?.deploys.acceptance ?? null),
      production: await productionOf(token, runsOf(runs, 'production.yml'), stored?.deploys.production ?? null),
      storybook: deployOf(runsOf(runs, 'storybook.yml'), stored?.deploys.storybook ?? null),
    },
    environment: env['SITE_ENV'],
    main: { sha: main.sha, version },
    running: running ? { behind: await behindOf(running), sha: running, version: await versionOf(running) } : null,
    ...pullsOf(pulls),
  })
}

/**
 * The open pull requests without the one of release-please, and the version that one names. A
 * pull request from a fork is never the release, whatever its branch is called.
 */
function pullsOf(pulls: z.infer<typeof pullsSchema>) {
  const isRelease = ({ head }: (typeof pulls)[number]) =>
    head.repo?.full_name === repository && head.ref.startsWith('release-please--')
  const release = pulls.find(isRelease)
  const version = release && /\brelease (\d+\.\d+\.\d+)\b/u.exec(release.title)?.[1]
  const others = pulls.filter((pull) => !isRelease(pull))

  return {
    pullRequests: {
      dependabot: others.filter(({ user }) => user?.login === 'dependabot[bot]').length,
      open: others.length,
    },
    release: version
      ? { changes: (release.body?.match(/^\* /gmu) ?? []).length, number: release.number, version }
      : null,
  }
}

export const githubReader: StatusReader = { read: readGitHubValue, subject: 'github' }
