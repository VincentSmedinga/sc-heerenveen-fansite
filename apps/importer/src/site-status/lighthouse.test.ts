import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { answerGitHub, fakeGitHub, type FakeGitHub } from './fake-github.ts'
import { readLighthouseValue } from './lighthouse.ts'

const now = new Date('2027-01-01T12:00:00Z')
const later = new Date('2027-01-01T13:00:00Z')

let github: FakeGitHub

const asked = vi.fn((address: string) => Promise.resolve(answerGitHub(github, address)))

beforeEach(() => {
  github = fakeGitHub()
  asked.mockClear()
  vi.stubGlobal('fetch', asked)
})

afterEach(() => vi.unstubAllGlobals())

const read = (previous?: unknown, at = now) =>
  readLighthouseValue({ env: {}, failed: false, host: {}, now: at, previous })

const result = { fixedPassed: true, lcp: 900, measuredAt: '2027-01-01T05:17:00.000Z', pages: 6, score: 98 }

describe('the result of Lighthouse (issue 3065)', () => {
  it('reads the notice of the newest run', async () => {
    expect(await read()).toEqual({ checkedAt: now.toISOString(), result, runId: 50 })
  })

  it('asks for the notice of a run once, and for the runs once an hour', async () => {
    const first = await read()
    asked.mockClear()

    await read(first, new Date('2027-01-01T12:15:00Z'))
    expect(asked).not.toHaveBeenCalled()

    expect((await read(first, later)).result).toEqual(result)
    expect(asked).toHaveBeenCalledTimes(1)
  })

  it('keeps the result before a run without a notice', async () => {
    const first = await read()
    github.annotations = []

    expect(await read({ ...first, runId: 49 }, later)).toMatchObject({ result, runId: 50 })
    expect((await read(undefined, later)).result).toBeNull()
  })
})
