// A GitHub that answers the calls of the readers, for the tests. Nothing else imports it.
export const mainSha = 'a'.repeat(40)
export const oldSha = 'b'.repeat(40)

const run = (id: number, workflow: string, conclusion: null | string, extra: object = {}) => ({
  conclusion,
  event: 'push',
  id,
  path: `.github/workflows/${workflow}`,
  run_attempt: 1,
  status: conclusion === null ? 'in_progress' : 'completed',
  updated_at: '2027-01-01T11:10:00Z',
  ...extra,
})

export type FakeGitHub = {
  annotations: { message: string; title: string }[]
  /** The conclusion of the deploy job of each run of Production, by the id of the run. */
  jobs: Record<number, string>
  pulls: object[]
  runs: ReturnType<typeof run>[]
}

export const fakeGitHub = (changes: Partial<FakeGitHub> = {}): FakeGitHub => ({
  annotations: [
    { message: 'De tijdcontroles melden nog alleen', title: '' },
    {
      message: JSON.stringify({
        fixedPassed: true,
        lcp: 900,
        measuredAt: '2027-01-01T05:17:00.000Z',
        pages: 6,
        score: 98,
      }),
      title: 'Lighthouse-uitkomst',
    },
  ],
  jobs: { 30: 'skipped', 31: 'success' },
  pulls: [
    {
      body: '### Features\n\n* one\n* two\n',
      head: {
        ref: 'release-please--branches--main',
        repo: { full_name: 'VincentSmedinga/sc-heerenveen-fansite' },
      },
      number: 5,
      title: 'chore(main): release 1.1.0',
      user: { login: 'github-actions[bot]' },
    },
    {
      body: null,
      head: { ref: 'dependabot/npm/x', repo: { full_name: 'VincentSmedinga/sc-heerenveen-fansite' } },
      number: 6,
      title: 'build: bump x',
      user: { login: 'dependabot[bot]' },
    },
  ],
  runs: [
    run(10, 'ci.yml', 'success', { event: 'pull_request' }),
    run(11, 'ci.yml', 'success'),
    run(20, 'acceptance.yml', 'success'),
    // A run that found nothing to deploy, then the run that did deploy.
    run(30, 'production.yml', 'success', { event: 'workflow_run' }),
    run(31, 'production.yml', 'success', { event: 'workflow_run' }),
    run(40, 'storybook.yml', 'success'),
  ],
  ...changes,
})

export { run as fakeRun }

/** The answer to one call, as `fetch` gives it. */
export function answerGitHub(github: FakeGitHub, address: string | URL): Response {
  const url = new URL(address)
  const path = url.pathname.replace('/repos/VincentSmedinga/sc-heerenveen-fansite/', '')

  if (path === 'commits/main') return Response.json({ sha: mainSha })
  if (path === 'contents/package.json') {
    return Response.json({ version: url.searchParams.get('ref') === mainSha ? '1.0.1' : '1.0.0' })
  }
  if (path.startsWith('compare/')) return Response.json({ ahead_by: 3 })
  if (path === 'actions/runs') return Response.json({ workflow_runs: github.runs })
  if (path === 'pulls') return Response.json(github.pulls)
  if (path === 'actions/workflows/lighthouse.yml/runs') {
    return Response.json({ workflow_runs: [{ id: 50 }] })
  }
  if (path === 'actions/runs/50/jobs') return Response.json({ jobs: [{ id: 51 }] })
  if (path === 'check-runs/51/annotations') return Response.json(github.annotations)

  const jobs = /^actions\/runs\/(\d+)\/jobs$/u.exec(path)

  if (jobs) {
    return Response.json({
      jobs: [{ conclusion: github.jobs[Number(jobs[1])] ?? 'skipped', name: 'Deploy to production' }],
    })
  }

  return new Response('', { status: 404 })
}
