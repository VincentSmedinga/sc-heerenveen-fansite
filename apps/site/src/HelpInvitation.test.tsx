import { usePathname } from 'next/navigation'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

import { withoutIcons } from '#src/without-icons'

import NotFound from './app/not-found'
import { HelpInvitation } from './HelpInvitation'
import { ServerError } from './ServerError'

vi.mock('next/navigation', () => ({ usePathname: vi.fn() }))

const render = (pathname: string) => {
  vi.mocked(usePathname).mockReturnValue(pathname)

  return renderToStaticMarkup(<HelpInvitation />)
}

describe('HelpInvitation', () => {
  it('leads to Help mee with the address of the page it stands on', () => {
    expect(withoutIcons(render('/spelers/jan-de-vries'))).toContain(
      '<a href="/meehelpen?pagina=%2Fspelers%2Fjan-de-vries">Weet je meer? Help mee</a>',
    )
    expect(render('/wedstrijden')).toContain('pagina=%2Fwedstrijden"')
    expect(render('/tegenstanders')).toContain('pagina=%2Ftegenstanders"')
  })

  it.each([
    '/',
    '/nieuws',
    '/redactie',
    '/over-ons',
    '/beheer',
    '/beheer/wedstrijden',
    '/fans',
    '/fans/fankwis',
    '/contact',
    '/contact/verstuurd',
    '/meehelpen',
    '/meehelpen/verstuurd',
  ])('has no line on %s', (pathname) => {
    expect(render(pathname)).toBe('')
  })

  it('is turned off by the error page and by "niet gevonden"', () => {
    for (const page of [<NotFound key="404" />, <ServerError key="500" retryHref="/" />]) {
      expect(renderToStaticMarkup(page)).toContain('data-hf-no-invitation')
    }
  })
})
