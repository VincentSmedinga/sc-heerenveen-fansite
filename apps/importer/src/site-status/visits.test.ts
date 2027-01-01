import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { readVisitsValue } from './visits.ts'

// 13:00 in the Netherlands on 1 January.
const now = new Date('2027-01-01T12:00:00Z')
const env = {
  GOATCOUNTER_READ_TOKEN: 'read-key',
  GOATCOUNTER_URL: 'https://counter.example',
  SITE_ENV: 'production',
}

const asked = vi.fn<(address: URL) => Response>()
const wait = () => Promise.resolve()

/** The visitors of a day are the day of the month of its end, so each day differs. */
function answer(address: URL) {
  if (address.pathname.endsWith('/hits')) {
    // The path with the most views leads to another domain, so it is left out.
    const paths = ['//ergens.example', '/', '/nieuws', '/wedstrijden', '/spelers', '/nieuws/podcasts', '/privacy']

    return Response.json({ hits: paths.map((path, index) => ({ count: 90 - index, path })) })
  }

  const day = new Date(address.searchParams.get('end')!).getUTCDate()

  return Response.json({ total: day + 1, total_events: 1 })
}

beforeEach(() => {
  asked.mockReset()
  asked.mockImplementation(answer)
  vi.stubGlobal('fetch', (address: URL) => Promise.resolve(asked(address)))
})

afterEach(() => vi.unstubAllGlobals())

const totals = () => asked.mock.calls.filter(([address]) => address.pathname.endsWith('/total')).length

const read = (previous?: unknown, settings: Record<string, string> = env) =>
  readVisitsValue({ env: settings, failed: false, host: {}, now, previous }, wait)

describe('the visits of the site (issue 3066)', () => {
  it('reads thirteen days up to yesterday and the five most viewed pages of yesterday', async () => {
    const value = await read()

    if (!value.configured) throw new Error('configured')

    expect(value.days).toHaveLength(13)
    expect(value.days[0]).toEqual({ date: '2026-12-19', visitors: 19 })
    expect(value.days.at(-1)).toEqual({ date: '2026-12-31', visitors: 31 })
    expect(value.pages.map(({ path }) => path)).toEqual([
      '/',
      '/nieuws',
      '/wedstrijden',
      '/spelers',
      '/nieuws/podcasts',
    ])
  })

  it('asks only for yesterday when the other days are stored', async () => {
    const first = await read()

    asked.mockClear()

    expect(await read(first)).toEqual(first)
    expect(totals()).toBe(1)
    expect(asked).toHaveBeenCalledTimes(2)
  })

  it('keeps what it read when an older day fails, and asks no further', async () => {
    let total = 0

    asked.mockImplementation((address) =>
      address.pathname.endsWith('/total') && ++total > 3 ? new Response('', { status: 429 }) : answer(address),
    )

    const value = await read()

    if (!value.configured) throw new Error('configured')

    expect(value.days.map(({ date }) => date)).toEqual(['2026-12-29', '2026-12-30', '2026-12-31'])
    expect(totals()).toBe(4)
  })

  it('fails when GoatCounter does not give yesterday, without the key in the error', async () => {
    asked.mockReturnValue(new Response('', { status: 500 }))

    await expect(read()).rejects.toThrow('GoatCounter answered 500')
  })

  it('says that GoatCounter is not set up without the settings, and asks nothing', async () => {
    expect(await read(undefined, { SITE_ENV: 'acceptance' })).toEqual({ configured: false })
    expect(asked).not.toHaveBeenCalled()
  })
})
