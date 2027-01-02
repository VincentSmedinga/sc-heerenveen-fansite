// @vitest-environment jsdom
import { cleanup, render as mount } from '@testing-library/react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import GatePage, { metadata } from './page'

const requestHeaders = vi.hoisted(() => ({ value: new Headers() }))
vi.mock('next/headers', () => ({ headers: vi.fn(async () => requestHeaders.value) }))
vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('not found')
  },
}))

const render = async (query: Record<string, string> = {}) =>
  renderToStaticMarkup(await GatePage({ searchParams: Promise.resolve(query) }))

beforeEach(() => {
  requestHeaders.value = new Headers({ 'x-fansite-gate': '1' })
})

describe('the page of the gate', () => {
  it('has one h1, the two ways out with names of their own, and the form for the editors', async () => {
    const html = await render()

    expect(html.match(/<h1/g)).toHaveLength(1)
    const links = [...new DOMParser().parseFromString(html, 'text/html').querySelectorAll('a')]
    // Both leave acceptance, so both carry the arrow for another site.
    expect(links.map((link) => [link.textContent, link.getAttribute('href')])).toEqual([
      ['Naar de Fansite', 'https://sc.heerenveen.org'],
      ['Naar het forum', 'https://forum.heerenveen.org'],
    ])
    for (const link of links) {
      expect(link.querySelector('svg'), link.textContent).not.toBeNull()
    }
    expect(html).toMatch(/<form[^>]*action="\/toegang\/aanvragen"[^>]*method="post"/)
    expect(html).toContain('E-mailadres van je account')
    expect(html.indexOf('Naar het forum')).toBeLessThan(html.indexOf('<form'))
    expect(metadata.robots).toEqual({ follow: false, index: false })
  })

  it('puts the form for the editors in a card that is named after its heading', async () => {
    const page = new DOMParser().parseFromString(await render({ fout: 'ongeldig' }), 'text/html')
    const card = page.querySelector('section[aria-labelledby="redactie"]')

    expect(card?.querySelector('h2#redactie')?.textContent).toBe('Voor de redactie')
    expect(card?.querySelector('form')).not.toBeNull()
    expect(card?.querySelector('a[href="#e-mail"]')).not.toBeNull()
    expect(card?.querySelector('a[href^="https:"]')).toBeNull()
  })

  it('gives the summary of a wrong address the focus when the page has loaded', async () => {
    mount(await GatePage({ searchParams: Promise.resolve({ fout: 'ongeldig' }) }))

    expect(document.activeElement?.id).toBe('fouten')
    expect(document.activeElement?.textContent).toContain('Er is iets mis')
    cleanup()
  })

  it('sends the page to come back to with the form, and the homepage for anything else', async () => {
    expect(await render({ terug: '/spelers' })).toContain('name="terug" value="/spelers"')
    expect(await render({ terug: '//elders.test' })).toContain('name="terug" value="/"')
    expect(await render()).toContain('name="terug" value="/"')
  })

  it('shows a wrong address at the field, and the limit above the form', async () => {
    const wrong = await render({ fout: 'ongeldig' })
    const limited = await render({ fout: 'te-veel' })

    expect(wrong).toContain('href="#e-mail"')
    expect(wrong).toContain('aria-invalid="true"')
    expect(limited).toContain('Er zijn te veel links gevraagd.')
    expect(limited).not.toContain('aria-invalid="true"')
  })

  it('is not found for a request that did not come through the gate', async () => {
    requestHeaders.value = new Headers()

    await expect(render()).rejects.toThrow('not found')
  })
})
