import type * as React from 'react'

import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { limitedMessage, logInErrorMessages, type LogInState } from '#src/fans/log-in-form'

import { PageLogIn } from './PageLogIn'

const { state } = vi.hoisted(() => ({ state: { current: { value: '' } as unknown } }))

vi.mock('react', async (importOriginal) => ({
  ...(await importOriginal<typeof React>()),
  useActionState: () => [state.current, () => undefined],
}))
vi.mock('./actions', () => ({ requestLogIn: vi.fn() }))

const show = (next: LogInState) => {
  state.current = next
}

beforeEach(() => show({ value: '' }))

const show1 = (props: Partial<Parameters<typeof PageLogIn>[0]> = {}) =>
  renderToStaticMarkup(<PageLogIn level={2} message="Log in om te proeven." returnTo="/fans/proef" {...props} />)

describe('the way in', () => {
  it('is the card to log in, named after its heading, with one sentence and the form', () => {
    const html = show1()

    expect(html).toMatch(
      /^<section class="hf-card hf-card-warm hf-log-in-card hf-screen-only" aria-labelledby="inloggen-kop" id="inloggen"><h2 class="hf-heading-2" id="inloggen-kop">Inloggen<\/h2>/,
    )
    expect(html).toContain(
      '<p>Log in om te proeven. We mailen je een link en een code. Je hebt geen wachtwoord nodig.</p>',
    )
    expect(html).not.toContain('<hr')
    expect(html).toMatch(/name="terug"[^>]*value="\/fans\/proef"/)
    expect(html).toMatch(/autocomplete="email"/i)
    expect(html).toMatch(/<label[^>]*>E-mailadres/)
  })

  it('is the same card on its own and inside the card of a game: the container, not the page, decides', () => {
    const own = show1()
    const inside = renderToStaticMarkup(
      <section className="hf-card">
        <PageLogIn level={3} message="Log in om te proeven." returnTo="/fans/proef" />
      </section>,
    )

    expect(own).toContain('hf-card-warm hf-log-in-card')
    expect(inside).toContain('hf-card-warm hf-log-in-card')
    expect(inside).toMatch(/<h3 class="hf-heading-3" id="inloggen-kop">Inloggen<\/h3>/)
  })

  it('has the envelope on the button and the circled person with a plus behind the link to an account', () => {
    const html = show1()

    expect(html).toMatch(
      /<button type="submit"><span class="hf-icon-word"><span class="hf-icon-head"><svg aria-hidden="true"/,
    )
    expect(html).toContain('<path d="m2.5 5 5.5 4 5.5-4">')
    expect(html).toMatch(
      /Maak een <span class="hf-icon-word">accoun<span class="hf-icon-tail">t<svg aria-hidden="true"/,
    )
    expect(html).toContain('<circle cx="7" cy="5.75" r="1.6">')
    expect(html).toMatch(/hf-form-actions"><button[^>]*>[^]*me een link<\/button><a href="\/fans\/aanmelden">/)
  })

  it('stands behind its fold, which is closed until the form comes back with an error or a limit', () => {
    const folded = () => show1({ before: <p>Eerst dit.</p>, behind: 'Voorspellen' })
    const open = /<details[^>]* open=""/

    expect(folded()).toMatch(/<summary>Voorspellen[^]*<\/summary>[^]*Eerst dit\.[^]*Log in om te proeven/)
    expect(folded()).not.toMatch(open)

    show({ error: logInErrorMessages.empty, value: '' })
    expect(folded()).toMatch(open)

    for (const failure of ['limited', 'ceiling'] as const) {
      show({ failure, value: 'fan@example.test' })
      expect(folded()).toMatch(open)
    }

    show({ failure: 'limited', value: '' })
    expect(show1()).toContain(limitedMessage)
  })

  it('has no id twice, and an idPrefix for a page with more than one', () => {
    const ids = [...show1().matchAll(/ id="([^"]+)"/g)].map((match) => match[1])

    expect(new Set(ids).size).toBe(ids.length)
    expect(show1({ idPrefix: 'wedstrijd-12-' })).toContain('id="wedstrijd-12-inloggen"')
  })

  it('puts an error at the field and in the list, one heading under the heading of the card', () => {
    show({ error: logInErrorMessages.invalid, value: 'geen-adres' })

    for (const [level, under] of [
      [2, 3],
      [3, 4],
    ] as const) {
      const html = show1({ level })

      expect(html).toMatch(new RegExp(`<h${under}[^>]*>Kijk nog even naar 1 ding</h${under}>`))
      expect(html.split(logInErrorMessages.invalid)).toHaveLength(3)
      expect(html).toContain('value="geen-adres"')
    }
  })

  it('leaves the card off paper and keeps what stands above it', () => {
    const html = show1({ before: <p>Eerst dit.</p> })

    expect(html).toMatch(/^<p>Eerst dit\.<\/p><section class="[^"]*hf-screen-only"/)
    expect(html.match(/hf-screen-only/g)).toHaveLength(1)
  })

  it('works without an address to go back to', () => {
    const html = show1({ returnTo: undefined })

    expect(html).not.toContain('name="terug"')
  })
})
