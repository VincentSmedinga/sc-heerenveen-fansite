import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

import { withoutIcons } from '#src/without-icons'

import StandPage, { generateMetadata } from './page'

vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND')
  },
  redirect: (url: string) => {
    throw new Error(`redirect to ${url}`)
  },
  useRouter: () => ({ push: vi.fn() }),
}))
vi.mock('#src/fans/require-supporter', () => ({ currentSupporter: async () => undefined }))
vi.mock('#src/fans/fjouwer-ranking', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  rankedSeasons: async () => [],
  seasonRanking: vi.fn(),
}))

describe('the page Stand Fjouwer', () => {
  it('starts with the link back to Fjouwer, before the heading', async () => {
    const html = renderToStaticMarkup(await StandPage({ searchParams: Promise.resolve({}) }))

    expect(html).toMatch(/^<main[^>]*><div class="hf-page-back"[^>]*><p><a href="\/fans\/fjouwer"/)
    expect(withoutIcons(html)).toContain('<a href="/fans/fjouwer">Fjouwer</a>')
    expect(html.indexOf('href="/fans/fjouwer"')).toBeLessThan(html.indexOf('<h1'))
  })

  it('is not indexed', () => {
    expect(generateMetadata()).toMatchObject({ robots: { index: false } })
  })
})
