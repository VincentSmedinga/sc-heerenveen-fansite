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

    expect(html).toContain('<a href="/privacy#account">Wat we bewaren</a>')
  })
})

describe('the card "Je account" beside the form (#2268)', () => {
  it('says what an account is, how you log in, who sees what, and where the rest is', async () => {
    const html = renderToStaticMarkup(await SignUpPage({ searchParams: Promise.resolve({}) }))
    const card = html.split('<section').find((part) => part.includes('id="je-account"')) ?? ''

    expect(card).toMatch(/<h2[^>]*>Je account<\/h2>/)
    expect(card).toContain('Een account is een schermnaam en een e-mailadres.')
    expect(card).toContain('Je logt in met een link en een code die we je mailen.')
    expect(card).toContain('Anderen zien je schermnaam en je punten in de standen.')
    expect(card).toContain('<a href="/fans/mijn-account">Mijn account</a>')
    expect(card).toContain('<a href="/privacy#account">Privacy</a>')
  })

  it('stands after the form in the source, so under it on a phone', async () => {
    const html = renderToStaticMarkup(await SignUpPage({ searchParams: Promise.resolve({}) }))

    expect(html.indexOf('<form')).toBeLessThan(html.indexOf('id="je-account"'))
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
