import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { answerGitHub, fakeGitHub, type FakeGitHub, fakeRun, mainSha, oldSha } from './fake-github.ts'
import { readGitHubValue } from './github.ts'

const now = new Date('2027-01-01T12:00:00Z')
const token = 'github_pat_secret'

let app: string
let github: FakeGitHub

const asked = vi.fn((address: string, options: RequestInit) => {
  void options

  return Promise.resolve(answerGitHub(github, address))
})

beforeEach(() => {
  github = fakeGitHub()
  app = mkdtempSync(path.join(tmpdir(), 'fansite-app-'))
  writeFileSync(path.join(app, '.release'), `${oldSha}-123-1\n`)
  asked.mockClear()
  vi.stubGlobal('fetch', asked)
})

afterEach(() => {
  vi.unstubAllGlobals()
  rmSync(app, { force: true, recursive: true })
})

const read = (previous?: unknown, { at = now, env = {}, failed = false } = {}) =>
  readGitHubValue({ env: { SITE_ENV: 'production', ...env }, failed, host: { app }, now: at, previous })

const authorisation = () =>
  asked.mock.calls.map(([, options]) => (options.headers as Record<string, string>)['Authorization'])

const paths = () => asked.mock.calls.map(([address]) => new URL(address).pathname.split('fansite/')[1])

describe('what GitHub says about the site (issue 3065)', () => {
  it('reads the versions, the checks, the deploys, the pull requests and the release', async () => {
    expect(await read()).toEqual({
      checkedAt: now.toISOString(),
      checks: 'passed',
      deploys: {
        acceptance: { at: '2027-01-01T11:10:00Z', seen: '20-1', state: 'passed' },
        production: { at: '2027-01-01T11:10:00Z', seen: '30-1', state: 'passed' },
        storybook: { at: '2027-01-01T11:10:00Z', seen: '40-1', state: 'passed' },
      },
      environment: 'production',
      main: { sha: mainSha, version: '1.0.1' },
      pullRequests: { dependabot: 1, open: 1 },
      release: { changes: 2, number: 5, version: '1.1.0' },
      running: { behind: 3, sha: oldSha, version: '1.0.0' },
    })
    // The run that deployed nothing is passed over.
    expect(paths()).toContain('actions/runs/31/jobs')
  })

  it('knows no running commit without the file .release', async () => {
    rmSync(path.join(app, '.release'))

    expect((await read()).running).toBeNull()
  })

  it('names a failed deploy and failed or running checks', async () => {
    github.runs = [
      fakeRun(12, 'ci.yml', null),
      fakeRun(21, 'acceptance.yml', 'cancelled'),
      fakeRun(22, 'acceptance.yml', 'failure'),
      fakeRun(32, 'production.yml', 'failure', { event: 'workflow_run' }),
    ]

    const value = await read()

    expect(value.checks).toBe('running')
    expect(value.deploys.acceptance?.state).toBe('failed')
    expect(value.deploys.production?.state).toBe('failed')
    expect(value.deploys.storybook).toBeNull()
  })

  it('keeps a failed deploy of production while later runs deploy nothing', async () => {
    github.runs = [fakeRun(32, 'production.yml', 'failure', { event: 'workflow_run' })]
    const first = await read()

    github.runs.unshift(fakeRun(33, 'production.yml', 'success', { event: 'workflow_run' }))
    const second = await read(first, { at: new Date('2027-01-01T13:00:00Z') })

    expect(second.deploys.production).toMatchObject({ seen: '33-1', state: 'failed' })
  })

  it('counts no run as seen when it stops asking for jobs', async () => {
    const previous = await read()
    const idle = [69, 68, 67, 66, 65, 64].map((id) =>
      fakeRun(id, 'production.yml', 'success', { event: 'workflow_run' }),
    )
    github.runs = [...idle, fakeRun(63, 'production.yml', 'failure', { event: 'workflow_run' })]

    const value = await read(previous, { at: new Date('2027-01-01T13:00:00Z') })

    expect(value.deploys.production).toEqual(previous.deploys.production)
  })

  it('takes no release from a fork', async () => {
    github.pulls = [
      {
        body: '* one',
        head: { ref: 'release-please--branches--main', repo: { full_name: 'someone/fork' } },
        number: 7,
        title: 'chore(main): release 9.9.9',
        user: { login: 'someone' },
      },
    ]

    const value = await read()

    expect(value.release).toBeNull()
    expect(value.pullRequests).toEqual({ dependabot: 0, open: 1 })
  })

  it('asks without a key, once an hour, and at once after a failure or a new version', async () => {
    const first = await read()

    expect(authorisation().filter(Boolean)).toEqual([])
    asked.mockClear()

    const later = new Date('2027-01-01T12:45:00Z')

    expect(await read(first, { at: later })).toEqual(first)
    expect(asked).not.toHaveBeenCalled()

    await read(first, { at: later, failed: true })
    expect(asked).toHaveBeenCalled()

    asked.mockClear()
    writeFileSync(path.join(app, '.release'), `${mainSha}-124-1\n`)
    expect((await read(first, { at: later })).running?.behind).toBe(0)
    expect(asked).toHaveBeenCalled()

    asked.mockClear()
    await read(first, { at: new Date('2027-01-01T13:00:00Z') })
    expect(asked).toHaveBeenCalled()
  })

  it('sends the key of the setting, and asks again each run', async () => {
    const env = { GITHUB_READ_TOKEN: token }
    const first = await read(undefined, { env })

    expect(new Set(authorisation())).toEqual(new Set([`Bearer ${token}`]))
    asked.mockClear()

    await read(first, { env })
    expect(asked).toHaveBeenCalled()
    // What can't change is not asked again.
    expect(paths()).not.toContain('contents/package.json')
    expect(paths().some((part) => part?.startsWith('compare'))).toBe(false)
    expect(JSON.stringify(first)).not.toContain(token)
  })

  it('throws without the key in the message when GitHub refuses or is silent', async () => {
    const env = { GITHUB_READ_TOKEN: token }

    asked.mockImplementationOnce(() => Promise.resolve(new Response('', { status: 403 })))
    await expect(read(undefined, { env })).rejects.toThrow(/^GitHub answered 403$/u)

    asked.mockImplementationOnce(() => Promise.reject(new Error(`Bearer ${token}`)))
    await expect(read(undefined, { env })).rejects.toThrow(/^GitHub did not answer$/u)
  })

  it('refuses a wrong key without naming it, and asks nothing', async () => {
    await expect(read(undefined, { env: { GITHUB_READ_TOKEN: `${token} x` } })).rejects.toThrow(
      /GITHUB_READ_TOKEN(?!.*secret)/u,
    )
    expect(asked).not.toHaveBeenCalled()
  })
})
