import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { email } from '#src/contact'
import { requireSupporter } from '#src/fans/require-supporter'

import BlockedPage from './page'

vi.mock('#src/fans/require-supporter', () => ({ requireSupporter: vi.fn() }))
vi.mock('next/navigation', () => ({
  redirect: (url: string) => {
    throw new Error(`redirect ${url}`)
  },
}))

beforeEach(() => {
  vi.mocked(requireSupporter)
    .mockReset()
    .mockResolvedValue({ blocked: true, supporterId: 3 } as never)
})

describe('the page of a blocked fan', () => {
  it('says the account is blocked, with the ways to reach the editors and to Mijn account', async () => {
    const html = renderToStaticMarkup(await BlockedPage())

    expect(html).toMatch(/<h1[^>]*>Je account is geblokkeerd<\/h1>/)
    expect(html).toContain('De redactie heeft je account geblokkeerd.')
    expect(html).toContain(`href="mailto:${email}"`)
    expect(html).toMatch(/href="\/contact"[^>]*>Contact</)
    expect(html).toMatch(/href="\/fans\/mijn-account"[^>]*>Mijn account</)
    expect(html).not.toMatch(/<form|<button|<input/)
  })

  it('lets a blocked account in, and sends a fan who is not blocked to Fans', async () => {
    vi.mocked(requireSupporter).mockResolvedValue({ blocked: false, supporterId: 3 } as never)

    await expect(BlockedPage()).rejects.toThrow('redirect /fans')
    expect(requireSupporter).toHaveBeenCalledWith(expect.objectContaining({ blocked: 'allow' }))
  })
})
