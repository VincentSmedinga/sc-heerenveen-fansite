import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { loadPlayerPage, type PlayerPage } from '#src/player-page'
import { readStories } from '#src/stories-read'
import { withoutIcons } from '#src/without-icons'

import PlayerStoriesPage, { generateMetadata } from './page'

vi.mock('#src/player-page', () => ({ loadPlayerPage: vi.fn() }))
vi.mock('#src/stories-read', () => ({ readStories: vi.fn() }))

const player = { name: 'Jan de Vries', personId: 7, slug: 'jan-de-vries' } as PlayerPage

const params = (seizoen = 'jan-de-vries') => ({ params: Promise.resolve({ seizoen }) })

const show = async (seizoen?: string) => withoutIcons(renderToStaticMarkup(await PlayerStoriesPage(params(seizoen))))

/** The digest of the error that `notFound()` and `permanentRedirect()` throw. */
const digestOf = (promise: Promise<unknown>) =>
  promise.then(
    () => undefined,
    (error: unknown) => (error as { digest?: string }).digest,
  )

beforeEach(() => {
  vi.mocked(loadPlayerPage).mockReset().mockResolvedValue({ kind: 'found', page: player })
  vi.mocked(readStories)
    .mockReset()
    .mockResolvedValue([
      { id: 1, screenName: 'Testfan', submittedAt: new Date('2026-12-20T10:00:00Z'), text: 'Een verzonnen verhaal.' },
    ])
})

describe('the page with all stories at a player (#2233)', () => {
  it('shows the stories under the name of the player, with the way back and to the form', async () => {
    const html = await show()

    expect(readStories).toHaveBeenCalledWith({ personId: 7 })
    expect(html).toContain('href="/spelers/jan-de-vries"')
    expect(html).toContain('Terug naar de speler')
    expect(html).toContain('Jan de Vries')
    expect(html).toContain('Een verzonnen verhaal.')
    expect(html).toContain('href="/fans/fan-e-tribune/spelers/jan-de-vries"')
  })

  it('says there are none at this player', async () => {
    vi.mocked(readStories).mockResolvedValue([])

    expect(await show()).toContain('Nog geen verhalen bij deze speler.')
  })

  it('is never indexed, and has the name of the player in its title', async () => {
    expect(await generateMetadata(params())).toEqual({
      robots: { index: false },
      title: 'Fan ’e tribune: Jan de Vries',
    })
  })

  it('leads an old name on for good, and is "niet gevonden" for a season or a name of nobody', async () => {
    vi.mocked(loadPlayerPage).mockResolvedValue({ kind: 'moved', slug: 'johannes-de-vries' })
    expect(await digestOf(show('jan-de-vries'))).toContain('/spelers/johannes-de-vries/tribune;308')

    vi.mocked(loadPlayerPage).mockResolvedValue({ kind: 'unknown' })
    expect(await digestOf(show('niemand'))).toContain('404')
    expect(await digestOf(show('2025-26'))).toContain('404')
  })
})
