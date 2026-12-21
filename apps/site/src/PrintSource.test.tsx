// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it } from 'vitest'

import { paperAddress, PrintSource } from './PrintSource'

const startToPrint = () => window.dispatchEvent(new Event('beforeprint'))

afterEach(() => {
  cleanup()
  window.history.replaceState(null, '', '/')
})

describe('the line that says where a printed page comes from', () => {
  it('has the name of the site alone without JavaScript, and is only on paper', () => {
    const html = renderToStaticMarkup(<PrintSource />)

    expect(html).toBe('<p class="hf-meta hf-print-only">sc Heerenveen Fansite</p>')
  })

  it('gets the address when the browser starts to print, with the season and the competition', () => {
    window.history.replaceState(null, '', '/wedstrijden/2019-2020?competitie=eredivisie')
    const { container } = render(<PrintSource />)

    expect(container.textContent).toBe('sc Heerenveen Fansite')

    startToPrint()

    expect(container.textContent).toBe(
      `sc Heerenveen Fansite – ${window.location.origin}/wedstrijden/2019-2020?competitie=eredivisie`,
    )
  })

  it('has the address of the page of that moment, after another page or another choice', () => {
    window.history.replaceState(null, '', '/wedstrijden')
    const { container } = render(<PrintSource />)
    startToPrint()

    // What the router of the site does on a click: the address changes, the page stays.
    window.history.pushState(null, '', '/spelers/2023-2024')
    startToPrint()

    expect(container.textContent).toBe(`sc Heerenveen Fansite – ${window.location.origin}/spelers/2023-2024`)

    window.history.pushState(null, '', '/spelers/2023-2024?competitie=beker')
    startToPrint()

    expect(container.textContent).toBe(
      `sc Heerenveen Fansite – ${window.location.origin}/spelers/2023-2024?competitie=beker`,
    )
  })

  it('leaves a code from a mail off paper', () => {
    window.history.replaceState(null, '', '/fans/inloggen/bevestigen?token=geheim')
    const { container } = render(<PrintSource />)

    startToPrint()

    expect(container.textContent).toBe(`sc Heerenveen Fansite – ${window.location.origin}/fans/inloggen/bevestigen`)
  })
})

describe('the address for paper', () => {
  it('drops each parameter that holds a code and keeps the others and the part after #', () => {
    expect(paperAddress('https://example.test/a?token=1&competitie=europa&code=2&ref=3#stand')).toBe(
      'https://example.test/a?competitie=europa#stand',
    )
  })

  it('drops a code from a return address in a parameter, such as the one of logging in', () => {
    const back = '/fans/mijn-account/e-mailadres/bevestigen?token=geheim'
    const login = `/fans/inloggen?${new URLSearchParams({ terug: back }).toString()}`

    expect(paperAddress(`https://example.test${login}`)).toBe(
      'https://example.test/fans/inloggen?terug=%2Ffans%2Fmijn-account%2Fe-mailadres%2Fbevestigen',
    )
    // And one step deeper.
    expect(paperAddress(`https://example.test/a?${new URLSearchParams({ terug: login }).toString()}`)).not.toContain(
      'geheim',
    )
  })

  it('leaves a return address without a code as it is', () => {
    const address = 'https://example.test/fans/inloggen?terug=%2Ffans%2Ffoarsizzing%3Falle%3D1'

    expect(paperAddress(address)).toBe(address)
  })

  it('takes a value that starts with two slashes as text, not as a host', () => {
    const address = 'https://example.test/nieuws/zoeken?q=%2F%2F%5B'

    expect(paperAddress(address)).toBe(address)
  })

  it('leaves an address without a code as it is', () => {
    const address = 'https://example.test/nieuws/zoeken?q=de%20jong&aantal=40'

    expect(paperAddress(address)).toBe(address)
  })
})
