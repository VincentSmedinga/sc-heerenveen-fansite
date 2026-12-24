import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { withoutIcons } from '#src/without-icons'

import HelpPage, { metadata } from './page'
import SentPage, { metadata as sentMetadata } from './verstuurd/page'

const findHelpPage = vi.hoisted(() => vi.fn())

vi.mock('#src/help-page', () => ({ findHelpPage }))
vi.mock('./actions', () => ({ sendHelpMessage: vi.fn() }))

const player = { name: 'Jan de Vries', path: '/spelers/jan-de-vries' }
const match = { name: 'sc Heerenveen – AZ, 27 december 2026', path: '/wedstrijden/2026-27/2026-12-27-az' }

const render = async () => renderToStaticMarkup(await HelpPage({ searchParams: Promise.resolve({ pagina: 'x' }) }))
const renderSent = async () => renderToStaticMarkup(await SentPage({ searchParams: Promise.resolve({ pagina: 'x' }) }))

beforeEach(() => {
  vi.stubEnv('SITE_ENV', 'acceptance')
  findHelpPage.mockReset()
})

afterEach(() => {
  vi.unstubAllEnvs()
})

describe('the page Help mee', () => {
  it('is titled Help mee and is not for search engines', () => {
    expect(metadata).toMatchObject({ robots: { index: false }, title: 'Help mee' })
    expect(metadata.alternates).toBeUndefined()
  })

  it('says which page the message is about, with the name as a link back', async () => {
    findHelpPage.mockResolvedValue(player)
    const html = await render()

    expect(html).toContain('Samen weten we meer.')
    expect(html).toContain('Je bericht gaat over: <a href="/spelers/jan-de-vries">Jan de Vries</a>.')
    expect(html).toContain('<input type="hidden" name="pagina" value="/spelers/jan-de-vries"/>')
  })

  it('shows the address of a page without a name', async () => {
    findHelpPage.mockResolvedValue({ path: '/over-ons' })

    expect(await render()).toContain('https://acc.sc.heerenveen.org/over-ons</a>')
  })

  it('works without a page, with nothing of the value in it', async () => {
    findHelpPage.mockResolvedValue(undefined)
    const html = await render()

    expect(html).not.toContain('Je bericht gaat over')
    expect(html).not.toContain('name="pagina"')
  })

  it('is one form in a warm card, off paper, with a message and an optional email address', async () => {
    findHelpPage.mockResolvedValue(player)
    const html = await render()

    expect(html).toContain('<div class="hf-card hf-card-warm hf-screen-only"><form')
    expect(html).toMatch(/<label[^>]*for="bericht"[^>]*>Wat weet je\?</)
    expect(html).toMatch(/<label[^>]*for="naam"[^>]*>Naam/)
    expect(html).toMatch(/<label[^>]*for="e-mail"[^>]*>E-mailadres.*niet verplicht/)
    expect(html).toContain('Alleen als je antwoord wilt.')
    expect(withoutIcons(html)).toMatch(/<button [^>]*type="submit"[^>]*>Stuur naar de redactie<\/button>/)
  })
})

describe('the confirmation', () => {
  it('is not for search engines', () => {
    expect(sentMetadata).toMatchObject({ robots: { index: false } })
  })

  it.each([
    [player, 'de pagina over Jan de Vries'],
    [match, 'de pagina over sc Heerenveen – AZ, 27 december 2026'],
    [{ path: '/over-ons' }, 'de pagina'],
  ])('leads back to %o', async (page, text) => {
    findHelpPage.mockResolvedValue(page)
    const html = await renderSent()

    expect(html).toContain('Bedankt voor je hulp')
    expect(html).toContain(`<a href="${page.path}">${text}</a>`)
  })

  it('leads to the homepage without a page', async () => {
    findHelpPage.mockResolvedValue(undefined)

    expect(await renderSent()).toContain('<a href="/">de homepage</a>')
  })
})
