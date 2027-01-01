import type { Database } from '@fansite/db/client'

import { beforeEach, describe, expect, it, vi } from 'vitest'

import { readTasks } from './todo'

// The lines of Te doen whose counts have tests of their own: what each is called, where
// it leads and which season it picks. The counts are replaced here.

const counts = vi.hoisted(() => ({
  fields: new Map<string, number>(),
  held: { seasons: [] as string[], total: 0 },
  oldestHeld: undefined as Date | undefined,
  start: undefined as undefined | { href: string; kickoffAt: Date | null; label: string; matchDate: string },
  stats: new Map<string, number>(),
  waiting: { fansite: { seasons: [] as string[], total: 0 }, wikipedia: { seasons: [] as string[], total: 0 } },
  wrong: { seasons: [] as string[], total: 0 },
}))

vi.mock('@fansite/db/failing-imports', () => ({ readFailingImports: async () => [] }))
vi.mock('@fansite/db/player-field-differences', () => ({ countWaitingFieldDifferences: async () => counts.fields }))
vi.mock('@fansite/db/player-stat-differences', () => ({ countWaitingStatDifferences: async () => counts.stats }))
vi.mock('../fan-stories', () => ({ countFanStories: async () => ({ wachtend: 0 }), oldestWaitingStory: vi.fn() }))
vi.mock('../reader-messages', () => ({ countOpenReaderMessages: async () => 0, oldestOpenReaderMessage: vi.fn() }))
vi.mock('../match-entries', () => ({
  countHeldChanges: async () => counts.held,
  countWaitingDifferences: async () => counts.waiting,
  oldestHeldChange: async () => counts.oldestHeld,
}))
vi.mock('../match-records', () => ({ countRecordsToCheck: async () => counts.wrong }))
vi.mock('../up-next', () => ({ readStartStep: async () => counts.start }))

// In the season 2026/27.
const now = new Date('2027-01-01T11:00:00Z')
const read = () => readTasks({} as Database, undefined, now)

beforeEach(() => {
  counts.fields = new Map()
  counts.stats = new Map()
  counts.held = { seasons: [], total: 0 }
  counts.oldestHeld = undefined
  counts.start = undefined
  counts.waiting = { fansite: { seasons: [], total: 0 }, wikipedia: { seasons: [], total: 0 } }
  counts.wrong = { seasons: [], total: 0 }
})

describe('readTasks, the lines that wait for a decision', () => {
  it('names each with its number and link, in the season of now when it has any', async () => {
    const seasons = ['2026/27', '2024/25']

    counts.waiting = { fansite: { seasons, total: 2 }, wikipedia: { seasons, total: 1 } }
    counts.held = { seasons, total: 3 }
    counts.oldestHeld = new Date('2026-12-30T11:00:00Z')
    counts.stats = new Map([
      ['2024/25', 1],
      ['2026/27', 2],
    ])
    counts.fields = new Map([['2026/27', 1]])
    counts.wrong = { seasons, total: 1 }

    const list = '/beheer/wedstrijden?seizoen=2026-27#te-doen'

    expect((await read()).map(({ href, label, moment }) => [label, href, moment])).toEqual([
      ['1 afwijking van Wikipedia', list, undefined],
      ['2 verschillen uit het archief van de Fansite', list, undefined],
      ['3 wijzigingen van Wikipedia', list, 'van 30 december 2026'],
      ['3 spelerscijfers verschillen', '/beheer/spelers/kwaliteit/spelerscijfers/2026-27', undefined],
      ['1 spelersgegeven verschilt', '/beheer/spelers/kwaliteit/spelersgegevens/2026-27', undefined],
      ['1 wedstrijd met gegevens die niet kloppen', list, undefined],
    ])
  })

  it('leads to the newest season with work when the season of now has none', async () => {
    counts.stats = new Map([
      ['2019/20', 1],
      ['2024/25', 1],
    ])

    expect((await read()).map(({ href }) => href)).toEqual(['/beheer/spelers/kwaliteit/spelerscijfers/2024-25'])
  })

  it('ends with the step of the match, with its kick-off', async () => {
    counts.start = {
      href: '/beheer/wedstrijden/7',
      kickoffAt: new Date('2027-01-02T15:45:00Z'),
      label: 'Invullen: sc Heerenveen - Testdorp FC',
      matchDate: '2027-01-02',
    }
    counts.wrong = { seasons: ['2026/27'], total: 2 }

    expect((await read()).map(({ label, moment, tag }) => [tag, label, moment])).toEqual([
      ['Wacht op jou', '2 wedstrijden met gegevens die niet kloppen', undefined],
      ['Wedstrijd', 'Invullen: sc Heerenveen - Testdorp FC', 'morgen 16:45'],
    ])
  })
})
