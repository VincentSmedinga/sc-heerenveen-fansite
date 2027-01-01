import { yesterdayOf } from '@fansite/db/day-figures'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import ConfirmPage, { metadata as confirmMetadata } from './inloggen/bevestigen/page'
import LoginPage, { metadata as loginMetadata } from './inloggen/page'
import SentPage, { metadata as sentMetadata } from './inloggen/verstuurd/page'
import AdminPage, { metadata as adminMetadata } from './page'

const {
  countFigures,
  findSession,
  listRecentArticles,
  loginLinkWorks,
  readDataSummary,
  readSiteStatusPage,
  readTasks,
  readVisitsFigure,
  requireRole,
  sessionToken,
} = vi.hoisted(() => ({
  countFigures: vi.fn(),
  findSession: vi.fn(),
  listRecentArticles: vi.fn(),
  loginLinkWorks: vi.fn(),
  readDataSummary: vi.fn(),
  readSiteStatusPage: vi.fn(),
  readTasks: vi.fn(),
  readVisitsFigure: vi.fn(),
  requireRole: vi.fn(),
  sessionToken: vi.fn(),
}))

vi.mock('#src/database', () => ({ getDatabase: () => ({ db: {} }) }))
vi.mock('@fansite/db/day-figures', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  countFigures,
}))
vi.mock('#src/beheer/articles', () => ({ listRecentArticles }))
vi.mock('#src/beheer/dashboard/data', () => ({ readDataSummary }))
vi.mock('#src/beheer/dashboard/todo', () => ({ readTasks }))
vi.mock('#src/beheer/require-role', () => ({ requireRole, sessionToken }))
vi.mock('#src/beheer/site-status-page', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  readSiteStatusPage,
}))
vi.mock('#src/beheer/visits-page', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  readVisitsFigure,
}))
vi.mock('#src/beheer/sessions', () => ({ findSession, loginLinkWorks }))
vi.mock('next/navigation', () => ({
  redirect: (url: string) => {
    throw new Error(`redirect to ${url}`)
  },
}))

const fans = {
  accounts: 41,
  newAccounts: 3,
  picks: 12,
  predictions: 17,
  quizEntries: 6,
  raters: 9,
  ratings: 40,
  stories: 1,
  storiesWaiting: 1,
}

// Everything measured and well, a quarter of an hour before "now".
const measured = new Date('2027-01-01T10:45:00Z')
const usage = { failed: false, known: { at: measured, value: { limit: 100, used: 10 } }, tried: true }
const never = { failed: false, known: undefined, tried: false }
const siteStatus = {
  backup: { failed: false, known: { at: measured, value: [{ bytes: 1, takenAt: measured }] }, tried: true },
  figuresAt: measured,
  github: never,
  imports: { failing: [], feeds: { succeeding: 44, total: 44 } },
  lighthouse: never,
  memory: usage,
  storage: usage,
}

const summary = {
  attendance: { missing: 248, present: 1198 },
  lineUps: { missing: 0, present: 1446 },
  squads: { bijna: 15, compleet: 13, deels: 9 },
}

beforeEach(() => {
  countFigures.mockReset()
  countFigures.mockResolvedValue({ fans })
  findSession.mockReset()
  listRecentArticles.mockReset()
  listRecentArticles.mockResolvedValue([])
  loginLinkWorks.mockReset()
  readDataSummary.mockReset()
  readDataSummary.mockResolvedValue(summary)
  readSiteStatusPage.mockReset()
  readSiteStatusPage.mockResolvedValue(siteStatus)
  readTasks.mockReset()
  readTasks.mockResolvedValue([])
  readVisitsFigure.mockReset()
  readVisitsFigure.mockResolvedValue({ failed: false, known: undefined, tried: false })
  requireRole.mockReset()
  sessionToken.mockReset()
  sessionToken.mockResolvedValue(undefined)
})

/** The h1s, h2s and so on of some markup, as text. */
const headings = (html: string) =>
  [...html.matchAll(/<h([1-6])[^>]*>(.*?)<\/h\1>/g)].map(([, level, text]) => `h${level} ${text}`)

describe('every page of the admin', () => {
  it.each([
    ['the admin', adminMetadata],
    ['the login page', loginMetadata],
    ['the page after the request', sentMetadata],
    ['the page of the link', confirmMetadata],
  ])('tells search engines to stay away from %s', (_name, metadata) => {
    expect(metadata.robots).toEqual({ follow: false, index: false })
  })
})

describe('the admin', () => {
  /** The text of some markup, with a space for each tag. */
  const textOf = (html: string) => html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ')
  const hrefs = (html: string) => [...html.matchAll(/<a [^>]*href="([^"]*)"/g)].map(([, href]) => href)
  const sections = (html: string) => [...html.matchAll(/<section[^>]*aria-labelledby="([^"]*)"/g)].map(([, id]) => id)
  const account = (role: string, firstName = 'Eva') => ({ email: 'eva@example.org', firstName, role, userId: 7 })
  const render = async () => renderToStaticMarkup(await AdminPage())

  beforeEach(() => {
    vi.useFakeTimers({ now: new Date('2027-01-01T11:00:00Z') })
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('shows the owner the card Site after Te doen, beside it on a wide screen', async () => {
    requireRole.mockResolvedValue(account('owner'))

    const html = await render()

    expect(textOf(html)).toContain('Vrijdag 1 januari · ingelogd als Eva (eigenaar)')
    expect(requireRole).toHaveBeenCalledWith('owner', 'editor', 'author')
    expect(headings(html)).toEqual(['h1 Beheer', 'h2 Te doen', 'h2 Site', 'h2 Gisteren', 'h2 Gegevens'])
    expect(sections(html)).toEqual(['te-doen-kop', 'site-kop', 'gisteren-kop', 'gegevens-kop'])
    expect(html).toContain('todo site')
    expect(textOf(html)).toContain('Import, back-up en server: goed. Versie, snelheid en controles: niet te bepalen.')
    expect(readTasks).toHaveBeenCalledWith({}, siteStatus, expect.any(Date))
    // The link cards are gone: the menu is the map of the admin.
    expect(html).not.toContain('/beheer/artikelen')
    expect(listRecentArticles).not.toHaveBeenCalled()
  })

  it('shows an editor no card Site, with Te doen over the full width', async () => {
    requireRole.mockResolvedValue(account('editor'))

    const html = await render()

    expect(headings(html)).toEqual(['h1 Beheer', 'h2 Te doen', 'h2 Gisteren', 'h2 Gegevens'])
    expect(sections(html)).toEqual(['te-doen-kop', 'gisteren-kop', 'gegevens-kop'])
    expect(html).toContain('todo todo')
    expect(html).not.toContain('/beheer/stand')
    expect(readSiteStatusPage).not.toHaveBeenCalled()
    expect(readTasks).toHaveBeenCalledWith({}, undefined, expect.any(Date))
  })

  it('names the account by its address without a first name', async () => {
    requireRole.mockResolvedValue(account('owner', ''))

    expect(textOf(await render())).toContain('ingelogd als eva@example.org (eigenaar)')
  })

  it('says that nothing waits, or lists the tasks', async () => {
    requireRole.mockResolvedValue(account('editor'))

    expect(textOf(await render())).toContain('Niets te doen. Alles is bij.')

    readTasks.mockResolvedValue([
      {
        href: '/beheer/lezerspost',
        label: '2 berichten van bezoekers',
        moment: 'oudste 2 dagen',
        tag: 'Wacht op jou',
        tone: 'todo',
      },
    ])
    const html = await render()

    expect(textOf(html)).not.toContain('Niets te doen.')
    expect(hrefs(html)).toContain('/beheer/lezerspost')
    expect(textOf(html)).toContain('oudste 2 dagen')
  })

  it('counts the day before in Dutch time and shows the fans of it', async () => {
    requireRole.mockResolvedValue(account('editor'))

    const text = textOf(await render())

    expect(countFigures).toHaveBeenCalledWith(
      {},
      {
        date: '2026-12-31',
        end: new Date('2026-12-31T23:00:00Z'),
        start: new Date('2026-12-30T23:00:00Z'),
      },
    )
    expect(text).toContain('3 nieuwe fans, 41 in totaal')
    expect(text).toContain('17 Foarsizzing')
    expect(text).toContain('9 Útblinker: fans')
    expect(text).toContain('12 Fjouwer')
    expect(text).toContain('6 Fankwis')
  })

  describe('the visitors (issue 3066)', () => {
    const pageOf = async (role: 'editor' | 'owner') => {
      requireRole.mockResolvedValue(account(role))

      return renderToStaticMarkup(await AdminPage())
    }
    // A date far enough in the future would not be yesterday.
    const figure = (date: string, failed = false) => ({
      failed,
      known: { at: new Date(), value: { configured: true, days: [{ date, visitors: 214 }], pages: [] } },
      tried: true,
    })
    const yesterday = () => yesterdayOf(new Date()).date

    it('gives the owner the visitors of yesterday first, with a link to Bezoek', async () => {
      readVisitsFigure.mockResolvedValue(figure(yesterday()))

      const html = await pageOf('owner')

      expect(html).toMatch(/>214<\/span>\s*<span[^>]*>bezoekers</)
      expect(html.indexOf('bezoekers')).toBeLessThan(html.indexOf('nieuwe fans'))
      expect(html).toContain('href="/beheer/bezoek"')
    })

    it('shows an editor no visitors and no link, and does not read them', async () => {
      readVisitsFigure.mockResolvedValue(figure(yesterday()))

      const html = await pageOf('editor')

      expect(html).not.toContain('bezoekers')
      expect(html).not.toContain('/beheer/bezoek')
      expect(readVisitsFigure).not.toHaveBeenCalled()
    })

    it('says that the figures could not be read, and shows no older day as yesterday', async () => {
      readVisitsFigure.mockResolvedValue(figure('2000-01-01', true))

      const html = await pageOf('owner')

      expect(html).toContain('De cijfers van GoatCounter waren niet op te halen.')
      expect(html).not.toContain('214')
    })

    it('says that GoatCounter is not set up', async () => {
      readVisitsFigure.mockResolvedValue({
        failed: false,
        known: { at: new Date(), value: { configured: false } },
        tried: true,
      })

      expect(await pageOf('owner')).toContain('GoatCounter is op deze omgeving niet ingesteld.')
    })
  })

  it('says each bar of Gegevens in words, with links to Voetbal › Gegevens', async () => {
    requireRole.mockResolvedValue(account('owner'))

    const html = await render()
    const data = (html.match(/<section[^>]*aria-labelledby="gegevens-kop"[\s\S]*?<\/section>/) ?? [])[0] ?? ''
    const text = textOf(data)

    expect(text).toContain('Selecties per seizoen 13 compleet, 15 bijna, 9 deels')
    expect(text).toContain('Opstellingen per seizoen niets ontbreekt')
    expect(text).toContain('Toeschouwers per seizoen 248 ontbreken')
    // The last letter stands with the icon of the link.
    expect(data.replace(/<[^>]*>/g, '')).toContain('Alle gegevens per seizoen')
    expect(new Set(hrefs(data))).toEqual(new Set(['/beheer/gegevens']))
    expect(data).toContain('aria-hidden="true"')
  })

  it('shows an author only their own newest articles, and counts nothing else', async () => {
    requireRole.mockResolvedValue(account('author', 'Bo'))
    listRecentArticles.mockResolvedValue([
      { id: 3, publishedAt: null, title: 'Vooruitblik', updatedAt: new Date('2026-12-31T12:00:00Z') },
      {
        id: 2,
        publishedAt: new Date('2026-12-30T12:00:00Z'),
        title: 'Terugblik',
        updatedAt: new Date('2026-12-30T12:00:00Z'),
      },
      {
        id: 1,
        publishedAt: new Date('2027-01-03T12:00:00Z'),
        title: 'Straks',
        updatedAt: new Date('2026-12-29T12:00:00Z'),
      },
    ])

    const html = await render()

    expect(listRecentArticles).toHaveBeenCalledWith({}, 7, 5)
    expect(headings(html)).toEqual(['h1 Beheer', 'h2 Jouw artikelen'])
    expect(textOf(html)).toContain('Vooruitblik concept, gisteren')
    expect(textOf(html)).toContain('Terugblik gepubliceerd 30 december')
    expect(textOf(html)).toContain('Straks gepland voor 3 januari')
    expect(hrefs(html)).toEqual([
      '/beheer/artikelen/3',
      '/beheer/artikelen/2',
      '/beheer/artikelen/1',
      '/beheer/artikelen/nieuw',
      '/beheer/artikelen',
    ])
    for (const count of [readTasks, readSiteStatusPage, countFigures, readDataSummary]) {
      expect(count).not.toHaveBeenCalled()
    }
  })

  it('tells an author without articles so', async () => {
    requireRole.mockResolvedValue(account('author', 'Bo'))

    expect(textOf(await render())).toContain('Je hebt nog geen artikelen.')
  })

  it('shows nothing to somebody without a session', async () => {
    requireRole.mockRejectedValue(new Error('redirect to /beheer/inloggen'))

    await expect(AdminPage()).rejects.toThrow('redirect to /beheer/inloggen')
  })
})

describe('the login page', () => {
  const render = async (fout?: string) =>
    renderToStaticMarkup(await LoginPage({ searchParams: Promise.resolve(fout === undefined ? {} : { fout }) }))

  it('asks for an email address and nothing else: no password, no puzzle', async () => {
    const html = await render()

    expect(headings(html)).toEqual(['h1 Inloggen voor beheer'])
    expect(html.match(/<input[^>]*>/g)).toHaveLength(1)
    expect(html).toMatch(/<label[^>]*for="e-mail"[^>]*>E-mailadres<\/label>/)
    expect(html).toMatch(
      /<input[^>]*autoComplete="email"[^>]*type="email"|<input[^>]*type="email"[^>]*autoComplete="email"/i,
    )
    expect(html).toMatch(/<input[^>]*name="email"/)
    expect(html).toContain('Je hebt geen wachtwoord nodig.')
    expect(html.match(/<button[^>]*>(.*?)<\/button>/g)).toEqual(['<button type="submit">Stuur me een link</button>'])
    expect(html).not.toMatch(/captcha|password/i)
  })

  it('shows no error at first', async () => {
    expect(await render()).not.toContain('Er is iets mis')
  })

  it('shows a wrong address in the summary and at the field', async () => {
    const message = 'Vul een e-mailadres in, zoals naam@voorbeeld.nl.'
    const html = await render('ongeldig')

    expect(html).toContain('Er is iets mis')
    expect(html).toContain(`<a href="#e-mail">${message}</a>`)
    expect(html).toContain('aria-invalid="true"')
    expect(html.split(message)).toHaveLength(3)
  })

  it.each([
    ['te-veel', 'Er zijn te veel links gevraagd. Probeer het over een kwartier opnieuw.'],
    ['link', 'Die link werkt niet meer. Vraag hieronder een nieuwe aan.'],
  ])('says %s in a message above the form, and does not mark the field as wrong', async (fout, message) => {
    const html = await render(fout)

    expect(html).toContain(`<p>${message}</p>`)
    expect(html).not.toContain('Er is iets mis')
    expect(html).not.toContain('aria-invalid')
    expect(html.split(message)).toHaveLength(2)
  })

  it('shows no message for an error it does not know, and does not repeat what the address says', async () => {
    const html = await render('<script>alert(1)</script>')

    expect(html).not.toContain('Er is iets mis')
    expect(html).not.toContain('alert(1)')
  })

  it('goes on to the admin for somebody who is logged in already', async () => {
    sessionToken.mockResolvedValue('token')
    findSession.mockResolvedValue({ email: 'jelle@example.org', role: 'editor', userId: 1 })

    await expect(render()).rejects.toThrow('redirect to /beheer')
  })

  it('shows the form to somebody with a cookie whose session has ended', async () => {
    sessionToken.mockResolvedValue('token')
    findSession.mockResolvedValue(undefined)

    expect(await render()).toContain('Stuur me een link')
  })
})

describe('the page after the request', () => {
  const render = async (query: Record<string, string> = {}) =>
    renderToStaticMarkup(await SentPage({ searchParams: Promise.resolve(query) }))

  it('says the same to everybody: if the address has an account, a link and a code were mailed', async () => {
    const html = await render({ ref: 'abc' })

    expect(headings(html)).toEqual(['h1 Kijk in je mail'])
    expect(html).toContain('Als dit adres een account heeft, hebben we een link en een code gemaild.')
    expect(html).toContain('De link en de code werken 15 minuten en één keer.')
    expect(html).toContain('<a href="/beheer/inloggen">Een ander adres proberen</a>')
  })

  it('has a field for the code that iOS can fill in from the mail, with a label and no error at first', async () => {
    const html = await render({ ref: 'abc' })
    const input = html.match(/<input[^>]*name="code"[^>]*>/)?.[0] ?? ''

    expect(html).toMatch(/<label[^>]*for="code"[^>]*>Code uit de mail/)
    expect(input).toContain('autoComplete="one-time-code"')
    expect(input).toContain('inputMode="numeric"')
    expect(html).toContain('Inloggen met code')
    expect(html).not.toContain('Die code werkt niet')
    expect(html).not.toContain('abc')
  })

  it('shows one error for a code that did not work, on the field and in the summary', async () => {
    const html = await render({ fout: 'code', ref: 'abc' })

    expect(html.match(/Die code werkt niet\./g)).toHaveLength(2)
    expect(html).toContain('aria-invalid="true"')
  })

  it('has no field without a reference of a request', async () => {
    expect(await render()).not.toContain('name="code"')
  })
})

describe('the page of the link', () => {
  const render = async (token?: string) =>
    renderToStaticMarkup(await ConfirmPage({ searchParams: Promise.resolve(token === undefined ? {} : { token }) }))

  it('logs in only with a button, so opening the link does not use it up', async () => {
    loginLinkWorks.mockResolvedValue(true)

    const html = await render('abc')

    expect(headings(html)).toEqual(['h1 Inloggen'])
    // The page says that the link is right and what to do now, above the button, so the extra
    // click is no surprise.
    expect(html).toContain('Deze link klopt. Kies hieronder Inloggen om binnen te komen.')
    expect(html.indexOf('Deze link klopt.')).toBeLessThan(html.indexOf('<button'))
    expect(html).not.toContain('Deze link werkt niet')
    expect(html.match(/<button[^>]*>(.*?)<\/button>/g)).toEqual(['<button type="submit">Inloggen</button>'])
    expect(html).not.toContain('abc')
    expect(loginLinkWorks).toHaveBeenCalledExactlyOnceWith({}, 'abc')
  })

  it.each([undefined, 'abc'])(
    'says the link does not work for token %j that does not work, and links to a new one',
    async (token) => {
      loginLinkWorks.mockResolvedValue(false)

      const html = await render(token)

      expect(headings(html)).toEqual(['h1 Deze link werkt niet'])
      expect(html).toContain('De link is verlopen of al gebruikt.')
      expect(html).not.toContain('Deze link klopt')
      expect(html).toContain('<a href="/beheer/inloggen">Vraag een nieuwe link aan</a>')
      expect(html).not.toContain('<button')
    },
  )

  it('does not ask the database about an address without a token', async () => {
    await render()

    expect(loginLinkWorks).not.toHaveBeenCalled()
  })
})
