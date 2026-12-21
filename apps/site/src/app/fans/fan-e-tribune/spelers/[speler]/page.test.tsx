import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { currentSupporter } from '#src/fans/require-supporter'
import { findOwnPlayerStory, isAtLimit, type OwnStory } from '#src/fans/stories'
import { loadPlayerPage, type PlayerPage } from '#src/player-page'
import { withoutIcons } from '#src/without-icons'

import PlayerStoryPage from './page'

vi.mock('#src/database', () => ({ getDatabase: () => ({ db: {} }) }))
vi.mock('#src/fans/require-supporter', () => ({ currentSupporter: vi.fn(), requireSupporter: vi.fn() }))
vi.mock('#src/fans/stories', () => ({
  deleteStory: vi.fn(),
  findOwnPlayerStory: vi.fn(),
  isAtLimit: vi.fn(),
}))
vi.mock('#src/player-page', () => ({ loadPlayerPage: vi.fn() }))
vi.mock('next/navigation', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useRouter: () => ({ push: () => undefined }),
}))

const player = { name: 'Jan de Vries', personId: 7, slug: 'jan-de-vries' } as PlayerPage
const path = '/fans/fan-e-tribune/spelers/jan-de-vries'
const story: OwnStory = {
  path,
  status: 'approved',
  subject: {
    formPath: path,
    kind: 'player',
    name: 'Jan de Vries',
    personId: 7,
    publicPath: '/spelers/jan-de-vries',
  },
  submittedAt: new Date('2026-12-20T10:00:00Z'),
  text: 'Een verzonnen verhaal.',
}

const show = async (query: Record<string, string> = {}) =>
  withoutIcons(
    renderToStaticMarkup(
      await PlayerStoryPage({
        params: Promise.resolve({ speler: 'jan-de-vries' }),
        searchParams: Promise.resolve(query),
      }),
    ),
  )

const digestOf = (promise: Promise<unknown>) =>
  promise.then(
    () => undefined,
    (error: unknown) => (error as { digest?: string }).digest,
  )

beforeEach(() => {
  vi.mocked(currentSupporter).mockResolvedValue({ disabledAt: null, id: 3, screenName: 'Testfan' } as never)
  vi.mocked(loadPlayerPage).mockReset().mockResolvedValue({ kind: 'found', page: player })
  vi.mocked(findOwnPlayerStory).mockReset().mockResolvedValue(undefined)
  vi.mocked(isAtLimit).mockResolvedValue(false)
})

describe('the page of a story at a player (#2233)', () => {
  it('shows the name of the player, the field and the way back to him', async () => {
    const html = await show()

    expect(html).toMatch(/<h1[^>]*>Jouw verhaal<\/h1>/)
    expect(html).toContain('Jan de Vries')
    expect(html).toContain('Terug naar de speler')
    expect(html).toContain('href="/spelers/jan-de-vries"')
    expect(html).toContain('<textarea')
  })

  it('shows the story of the fan first, and says it is about this player when there was one', async () => {
    vi.mocked(findOwnPlayerStory).mockResolvedValue(story)

    const html = await show({ melding: 'bestond' })

    expect(html).toContain('Je had al een verhaal bij deze speler.')
    expect(html).toContain('Een verzonnen verhaal.')
    expect(html).not.toContain('<textarea')
  })

  it('keeps a story to read and delete when the player has no page any more', async () => {
    vi.mocked(loadPlayerPage).mockResolvedValue({ kind: 'unknown' })
    vi.mocked(findOwnPlayerStory).mockResolvedValue(story)

    const html = await show()

    expect(html).toContain('Een verzonnen verhaal.')
    expect(html).toContain('>Verwijderen</button>')
    expect(html).not.toContain('>Wijzigen</button>')
    expect(html).not.toContain('Terug naar de speler')
  })

  it('leads an old name on for good, and is "niet gevonden" for a name of nobody', async () => {
    vi.mocked(loadPlayerPage).mockResolvedValue({ kind: 'moved', slug: 'johannes-de-vries' })
    expect(await digestOf(show())).toContain('/fans/fan-e-tribune/spelers/johannes-de-vries;308')

    vi.mocked(loadPlayerPage).mockResolvedValue({ kind: 'unknown' })
    expect(await digestOf(show())).toContain('404')
  })
})
