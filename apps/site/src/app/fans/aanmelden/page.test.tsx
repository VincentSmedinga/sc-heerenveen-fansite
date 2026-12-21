import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'

import SignUpPage from './page'

vi.mock('#src/fans/require-supporter', () => ({ currentSupporter: vi.fn(() => Promise.resolve(undefined)) }))
vi.mock('next/navigation', () => ({
  notFound: vi.fn(() => {
    throw new Error('NEXT_NOT_FOUND')
  }),
}))

afterEach(() => vi.unstubAllEnvs())

describe('the page Account maken', () => {
  it('says what we keep, also what a fan writes', async () => {
    const html = renderToStaticMarkup(await SignUpPage({ searchParams: Promise.resolve({}) }))

    expect(html).toContain('We bewaren je schermnaam, je e-mailadres, wat je speelt en wat je schrijft.')
  })

  it('links "Wat we bewaren" to the part about accounts on the page Privacy', async () => {
    const html = renderToStaticMarkup(await SignUpPage({ searchParams: Promise.resolve({}) }))

    expect(html).toContain('<a href="/privacy#account">')
  })
})

describe('the cards beside the form (#2276)', () => {
  it('has the cards "Wat we bewaren" and "Heb je al een account?", each with its link', async () => {
    const html = renderToStaticMarkup(await SignUpPage({ searchParams: Promise.resolve({}) }))
    const keep = html.split('<section').find((part) => part.includes('id="bewaren-kop"')) ?? ''
    const has = html.split('<section').find((part) => part.includes('id="al-account-kop"')) ?? ''

    expect(keep).toMatch(/<h2[^>]*>Wat we bewaren<\/h2>/)
    expect(keep).toContain('<a href="/privacy#account">')
    expect(has).toMatch(/<h2[^>]*>Heb je al een account\?<\/h2>/)
    expect(has).toContain('<a href="/fans/inloggen">')
  })

  it('stand after the form in the source, so under it on a phone', async () => {
    const html = renderToStaticMarkup(await SignUpPage({ searchParams: Promise.resolve({}) }))

    expect(html.indexOf('<form')).toBeLessThan(html.indexOf('id="bewaren-kop"'))
    expect(html.indexOf('id="bewaren-kop"')).toBeLessThan(html.indexOf('id="al-account-kop"'))
  })

  it('has no second sentence about what we keep under the form', async () => {
    const html = renderToStaticMarkup(await SignUpPage({ searchParams: Promise.resolve({}) }))

    expect(html.split('We bewaren je schermnaam').length - 1).toBe(1)
  })
})

describe('the form of signing up (#2270)', () => {
  it('stands in a card with the heading Account maken, with narrow fields', async () => {
    const html = renderToStaticMarkup(await SignUpPage({ searchParams: Promise.resolve({}) }))
    const card = html.split('<section').find((part) => part.includes('id="account-maken"')) ?? ''

    expect(card).toMatch(/<h2[^>]*>Account maken<\/h2>/)
    expect(card).toContain('<form class="hf-form hf-form-narrow"')
  })

  it('has the circled person with a plus on the button, which keeps its name', async () => {
    const html = renderToStaticMarkup(await SignUpPage({ searchParams: Promise.resolve({}) }))
    const button = html.match(/<button type="submit">[^]*?<\/button>/)?.[0] ?? ''

    expect(button).toContain('<circle cx="7" cy="5.75" r="1.6">')
    expect(button.replace(/<[^>]+>/g, '')).toBe('Account maken')
  })
})
