import type { Match } from '@fansite/db/schema'

import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { currentSupporter } from '#src/fans/require-supporter'
import { findOwnStory, findStoryMatch, isAtLimit, type OwnStory } from '#src/fans/stories'
import { dots } from '#src/test-dots'

import StoryPage from './page'

// The page of a fan's story at a match (#2230), in each of its states.

vi.mock('#src/database', () => ({ getDatabase: () => ({ db: {} }) }))
vi.mock('#src/fans/require-supporter', () => ({ currentSupporter: vi.fn() }))
vi.mock('#src/fans/stories', () => ({ findOwnStory: vi.fn(), findStoryMatch: vi.fn(), isAtLimit: vi.fn() }))
vi.mock('./actions', () => ({ deleteStoryAction: vi.fn(), saveStoryAction: vi.fn() }))
vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND')
  },
  redirect: vi.fn(),
}))

const match = {
  competition: 'Eredivisie',
  goalsAgainst: 1,
  goalsFor: 2,
  home: true,
  id: 7,
  matchDate: '2026-12-19',
  opponent: 'FC Twente',
  status: 'played',
} as Match

const path = '/fans/fan-e-tribune/wedstrijden/2026-27/2026-12-19-fc-twente'

const story: OwnStory = {
  path,
  status: 'approved',
  subject: { formPath: path, kind: 'match', match, publicPath: '/wedstrijden/2026-27/2026-12-19-fc-twente' },
  submittedAt: new Date('2026-12-20T10:00:00Z'),
  text: 'Wat een middag.',
}

const supporter = { disabledAt: null as Date | null, id: 3, screenName: 'Testfan' }

const show = async (query: Record<string, string> = {}) =>
  renderToStaticMarkup(
    await StoryPage({
      params: Promise.resolve({ seizoen: '2026-27', wedstrijd: '2026-12-19-fc-twente' }),
      searchParams: Promise.resolve(query),
    }),
  )

beforeEach(() => {
  vi.mocked(currentSupporter).mockResolvedValue(supporter as never)
  vi.mocked(findStoryMatch).mockResolvedValue(match)
  vi.mocked(findOwnStory).mockResolvedValue(undefined)
  vi.mocked(isAtLimit).mockResolvedValue(false)
})

describe('the page of a story at a match', () => {
  it('asks a visitor to log in', async () => {
    vi.mocked(currentSupporter).mockResolvedValue(undefined)

    const page = await show()

    expect(page).toContain('Log eerst in')
    expect(page).toContain('value="/fans/fan-e-tribune/wedstrijden/2026-27/2026-12-19-fc-twente"')
    expect(page).not.toContain('<textarea')
  })

  it('has the form for a fan without a story, with no maximum that cuts text', async () => {
    const page = await show()

    expect(page).toContain(dots('19 december 2026 · Eredivisie'))
    expect(page).toContain('sc Heerenveen 2–1 FC Twente')
    expect(page).toContain('Je schermnaam Testfan staat erbij.')
    expect(page).toContain('Insturen')
    expect(page).not.toMatch(/maxlength/i)
    expect(page).toContain('href="/wedstrijden/2026-27/2026-12-19-fc-twente"')
  })

  it('says it when the limit of the day is reached', async () => {
    vi.mocked(isAtLimit).mockResolvedValue(true)

    expect(await show()).toContain('Je hebt vandaag 10 keer iets ingestuurd. Morgen kan het weer.')
  })

  it.each([
    ['approved', 'Staat op de site'],
    ['waiting', 'Wacht op de redactie'],
    ['rejected', 'Niet geplaatst'],
  ] as const)('reads an own %s story first, in words', async (status, label) => {
    vi.mocked(findOwnStory).mockResolvedValue({ ...story, status })

    const page = await show()

    expect(page).toContain(label)
    expect(page).toMatch(/<blockquote[^>]*>.*Wat een middag\./)
    expect(page).toContain('Wijzigen')
    expect(page).toContain('Verwijderen')
    expect(page).not.toContain('<textarea')
  })

  it('shows the field with the story to change it, and says what that does', async () => {
    vi.mocked(findOwnStory).mockResolvedValue(story)

    const page = await show({ stap: 'wijzigen' })

    expect(page).toContain('Tot dan staat het niet op de site.')
    expect(page).toMatch(/<textarea[^>]*>Wat een middag\.<\/textarea>/)
    expect(page).toContain('Opslaan')
  })

  it('asks before it deletes', async () => {
    vi.mocked(findOwnStory).mockResolvedValue(story)

    expect(await show({ stap: 'verwijderen' })).toContain('Verhaal verwijderen?')
  })

  it('lets a blocked fan read and delete, and not write', async () => {
    vi.mocked(currentSupporter).mockResolvedValue({ ...supporter, disabledAt: new Date() } as never)
    vi.mocked(findOwnStory).mockResolvedValue(story)

    const page = await show({ stap: 'wijzigen' })

    expect(page).toContain('Je account is geblokkeerd.')
    expect(page).toContain('value="verwijderen"')
    expect(page).not.toContain('value="wijzigen"')
    expect(page).not.toContain('<textarea')
  })

  it('keeps showing a story of a match that has no page any more, without a way back to it', async () => {
    vi.mocked(findStoryMatch).mockResolvedValue(undefined)
    vi.mocked(findOwnStory).mockResolvedValue(story)

    const page = await show()

    expect(page).toContain('Wat een middag.')
    expect(page).not.toContain('value="wijzigen"')
    expect(page).not.toContain('>Wedstrijd</a>')
  })

  it('is not there for a match without a story that can not get one', async () => {
    vi.mocked(findStoryMatch).mockResolvedValue(undefined)

    await expect(show()).rejects.toThrow('NEXT_NOT_FOUND')
  })
})
