import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { LatestStory, OwnStory } from '#src/fans/stories'

import TribunePage, { generateMetadata } from './page'

/** The words of the link to `href`, without the tags around its last word and its arrow. */
const linkText = (html: string, href: string) =>
  new RegExp(`<a[^>]*href="${href}"[^>]*>(.*?)</a>`, 's').exec(html)?.[1]?.replaceAll(/<[^>]*>/g, '')

const { currentSupporter } = vi.hoisted(() => ({
  currentSupporter: vi.fn((): Promise<undefined | { disabledAt: Date | null; id: number }> =>
    Promise.resolve(undefined),
  ),
}))
const reads = vi.hoisted(() => ({
  figures: { matches: 7, players: 3, stories: 12 },
  latest: [] as unknown[],
  matchPath: undefined as string | undefined,
  own: [] as unknown[],
}))

vi.mock('#src/database', () => ({ getDatabase: () => ({ db: {} }) }))
vi.mock('#src/fans/require-supporter', () => ({ currentSupporter }))
vi.mock('#src/fans/stories', () => ({
  latestStoryMatchPath: () => Promise.resolve(reads.matchPath),
  listLatestStories: () => Promise.resolve(reads.latest),
  listStories: () => Promise.resolve(reads.own),
  storyFigures: () => Promise.resolve(reads.figures),
}))
vi.mock('../inloggen/PageLogIn', () => ({ PageLogIn: () => <p>het formulier om in te loggen</p> }))

const match = {
  competition: 'Eredivisie',
  home: true,
  matchDate: '2026-11-22',
  opponent: 'Fortuna Sittard',
  status: 'played',
} as Extract<LatestStory['subject'], { kind: 'match' }>['match']

const subject = {
  formPath: '/fans/fan-e-tribune/wedstrijden/2026-27/2026-11-22-fortuna-sittard',
  kind: 'match',
  match,
  publicPath: '/wedstrijden/2026-27/2026-11-22-fortuna-sittard',
} as const

const latest: LatestStory[] = [
  { id: 1, screenName: 'Pompebled', subject, submittedAt: new Date('2026-11-22T12:00:00Z'), text: 'Wat een middag.' },
]
const own: OwnStory[] = [
  {
    path: subject.formPath,
    status: 'waiting',
    subject,
    submittedAt: new Date('2026-11-23T12:00:00Z'),
    text: 'Mijn verhaal.',
  },
]

const render = async () => renderToStaticMarkup(await TribunePage())
const headings = (html: string) =>
  [...html.matchAll(/<h([12])[^>]*>(.*?)<\/h\1>/g)].map(([, level, text]) => `h${level}: ${text}`)

afterEach(() => {
  vi.unstubAllEnvs()
})

beforeEach(() => {
  currentSupporter.mockResolvedValue(undefined)
  reads.latest = latest
  reads.own = []
  reads.matchPath = subject.formPath
})

describe('the page Fan ’e tribune without a login', () => {
  it('says what Fan ’e tribune is, has the way in and the newest stories, and the figures and rules beside', async () => {
    const html = await render()

    expect(headings(html)).toEqual([
      'h1: Fan ’e tribune',
      'h2: Fan ’e tribune',
      'h2: Nieuwste verhalen',
      'h2: In cijfers',
      'h2: Spelregels',
    ])
    expect(html).toContain('het formulier om in te loggen')
    expect(html).toContain('Wat een middag.')
    expect(html).toContain('Pompebled')
    expect(html).toContain('href="/wedstrijden/2026-27/2026-11-22-fortuna-sittard"')
    expect(html).toContain('verhalen van fans')
    expect(html).toContain('wedstrijden en 3 spelers waar fans over schreven')
    expect(html).toContain('href="/fans/fan-e-tribune/spelregels"')
    expect(html).not.toContain('Je verhalen')
  })

  it('has the colour of Fan ’e tribune on its cards, and shows only the screen name of a writer', async () => {
    const html = await render()

    expect(html).toContain('hf-card-game-tribune')
    expect(html).not.toContain('@')
  })

  it('says so when there is no story yet', async () => {
    reads.latest = []

    expect(await render()).toContain('Nog geen verhalen op de site.')
  })
})

describe('the page Fan ’e tribune with a login', () => {
  beforeEach(() => {
    currentSupporter.mockResolvedValue({ disabledAt: null, id: 5 })
  })

  it('has the card to write, "Je verhalen" and the newest stories, and only the rules beside', async () => {
    reads.own = own

    const html = await render()

    expect(headings(html)).toEqual([
      'h1: Fan ’e tribune',
      'h2: Schrijf een verhaal',
      'h2: Je verhalen',
      'h2: Nieuwste verhalen',
      'h2: Spelregels',
    ])
    expect(html).not.toContain('het formulier om in te loggen')
    expect(html).toContain('hf-card-strip')
    expect(linkText(html, subject.formPath)).toBe('Over de laatste wedstrijd')
    expect(linkText(html, '/spelers')).toBe('Over een speler')
    expect(html).not.toMatch(/<button[^>]*>Over (de laatste wedstrijd|een speler)/)
  })

  it('has one card for each story of the fan, with how it stands and the way to change it', async () => {
    reads.own = own

    const html = await render()

    expect(html).toContain('Mijn verhaal.')
    expect(html).toContain('Wacht op de redactie')
    expect(html).toContain(`href="${subject.formPath}"`)
    expect(html).toContain('aria-label="Wijzigen: het verhaal over')
    expect(html).toContain('Jij')
  })

  it('says that there is no story of the fan yet, and has no button for a match without a form', async () => {
    reads.matchPath = undefined

    const html = await render()

    expect(html).toContain('Je hebt nog geen verhaal geschreven.')
    expect(html).not.toContain('Over de laatste wedstrijd')
    expect(linkText(html, '/spelers')).toBe('Over een speler')
  })

  it('lets a blocked account read and delete its stories, but not write a new one', async () => {
    currentSupporter.mockResolvedValue({ disabledAt: new Date('2026-12-01T00:00:00Z'), id: 5 })
    reads.own = own

    const html = await render()

    expect(html).toContain('Mijn verhaal.')
    expect(html).not.toContain('Schrijf een verhaal')
    expect(html).not.toContain('Over een speler')
  })
})

describe('the metadata of the page Fan ’e tribune', () => {
  it('is for search engines for a visitor, and says noindex for a fan, whose stories are personal', async () => {
    vi.stubEnv('SITE_ENV', 'production')

    expect((await generateMetadata()).robots).not.toMatchObject({ index: false })

    currentSupporter.mockResolvedValue({ disabledAt: null, id: 5 })

    expect((await generateMetadata()).robots).toEqual({ follow: false, index: false })
  })
})
