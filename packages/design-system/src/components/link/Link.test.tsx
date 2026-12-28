import { render, screen } from '@testing-library/react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { Link, linkIcons } from './Link'

describe('Link', () => {
  it('is a link, named by its text, that goes to its href', () => {
    render(<Link href="https://www.omropfryslan.nl/">Omrop Fryslân</Link>)
    const link = screen.getByRole('link', { name: 'Omrop Fryslân' })

    expect(link.tagName).toBe('A')
    expect(link.getAttribute('href')).toBe('https://www.omropfryslan.nl/')
  })

  it('keeps the other attributes', () => {
    render(
      <Link className="extra" href="/nieuws" rel="noopener">
        Nieuws
      </Link>,
    )
    const link = screen.getByRole('link')

    expect(link.className).toBe('extra')
    expect(link.getAttribute('rel')).toBe('noopener')
  })

  it.each(['https://www.omropfryslan.nl/sport', 'www.omropfryslan.nl', 'redactie@example.nl'])(
    'marks a link whose text is the address %s, so it never gets a hyphen',
    (text) => {
      render(
        <Link className="extra" href="https://www.omropfryslan.nl/" icon="external-link">
          {text}
        </Link>,
      )

      expect(screen.getByRole('link').className).toBe('hf-link-address extra')
    },
  )

  it('gives a mailto link no class, because link.css finds it by its href', () => {
    expect(renderToStaticMarkup(<Link href="mailto:redactie@example.nl">redactie@example.nl</Link>)).toBe(
      '<a href="mailto:redactie@example.nl">redactie@example.nl</a>',
    )
  })

  it('keeps the attributes in the order they are given, the class too', () => {
    expect(
      renderToStaticMarkup(
        <Link aria-current="page" className="hf-navigation-link" href="/wedstrijden">
          Wedstrijden
        </Link>,
      ),
    ).toBe('<a aria-current="page" class="hf-navigation-link" href="/wedstrijden">Wedstrijden</a>')
    expect(renderToStaticMarkup(<Link href="/wedstrijden">Wedstrijden</Link>)).toBe(
      '<a href="/wedstrijden">Wedstrijden</a>',
    )
  })

  it.each(['Omrop Fryslân', 'Lees meer op www.omropfryslan.nl', 'Mail de redactie'])(
    'does not mark a link whose text is no address: %s',
    (text) => {
      render(<Link href="mailto:redactie@example.nl">{text}</Link>)

      expect(screen.getByRole('link').hasAttribute('class')).toBe(false)
    },
  )

  it('has no icon and no extra markup without the prop icon', () => {
    render(<Link href="/bronnen">Onze bronnen</Link>)

    expect(screen.getByRole('link').innerHTML).toBe('Onze bronnen')
  })

  it.each(['arrow-right', 'external-link'] as const)('puts the icon %s behind the text, with the last word', (icon) => {
    render(
      <Link href="/podcasts" icon={icon}>
        Alle podcasts
      </Link>,
    )
    const link = screen.getByRole('link')

    expect(link.innerHTML).toMatch(
      /^Alle <span class="hf-icon-word">podcast<span class="hf-icon-tail">s<svg [^>]*class="hf-icon"/,
    )
    expect(link.querySelector('.hf-icon-tail')?.lastElementChild?.tagName).toBe('svg')
  })

  it('puts the arrow to the left in front of the text, because it points back', () => {
    render(
      <Link href="/podcasts" icon="arrow-left">
        Vorige
      </Link>,
    )

    expect(screen.getByRole('link').innerHTML).toMatch(
      /^<span class="hf-icon-word"><span class="hf-icon-head"><svg [^>]*class="hf-icon"[^>]*>.*<\/svg>V<\/span>orige<\/span>$/,
    )
  })

  it('puts the arrow up in front of the text, because it leads to the whole', () => {
    render(
      <Link href="/beker" icon="arrow-up">
        Alle seizoenen
      </Link>,
    )

    expect(screen.getByRole('link', { name: 'Alle seizoenen' }).innerHTML).toMatch(
      /^<span class="hf-icon-word"><span class="hf-icon-head"><svg [^>]*class="hf-icon"/,
    )
  })

  it('is named by its text alone: the icon is hidden from assistive technology', () => {
    render(
      <Link href="https://forum.heerenveen.org" icon="external-link">
        Naar het forum
      </Link>,
    )

    expect(screen.getByRole('link', { name: 'Naar het forum' }).querySelector('svg')?.getAttribute('aria-hidden')).toBe(
      'true',
    )
  })

  it('puts the envelope in front of an address, with its first letter, because it says what the link does', () => {
    render(
      <Link href="mailto:fansite@heerenveen.org" icon="envelope">
        fansite@heerenveen.org
      </Link>,
    )
    const link = screen.getByRole('link', { name: 'fansite@heerenveen.org' })

    expect(link.innerHTML).toMatch(
      /^<span class="hf-icon-head"><svg [^>]*class="hf-icon"[^>]*>.*<\/svg>f<\/span>ansite@heerenveen\.org$/,
    )
    expect(link.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true')
  })

  it('puts the plus in front of the text, hidden from assistive technology', () => {
    render(
      <Link href="/beheer/artikelen/nieuw" icon="plus">
        Nieuw artikel
      </Link>,
    )
    const link = screen.getByRole('link', { name: 'Nieuw artikel' })

    expect(link.firstElementChild?.tagName.toLowerCase()).toBe('span')
    expect(link.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true')
    expect(link.textContent).toBe('Nieuw artikel')
  })

  it('knows where each icon stands: behind the text, except the ones that stand in front', () => {
    expect(linkIcons).toEqual({
      'arrow-left': 'before',
      'arrow-right': 'after',
      'arrow-up': 'before',
      envelope: 'before',
      'external-link': 'after',
      'person-plus': 'after',
      plus: 'before',
    })
  })

  it('only takes the icons of the list', () => {
    const elements = [
      // @ts-expect-error A link has no save icon.
      <Link href="/" icon="save">
        Meer
      </Link>,
    ]

    expect(elements).toHaveLength(1)
  })

  it('needs an href', () => {
    const elements = [
      // @ts-expect-error A link without a destination is not a link.
      <Link>Nergens</Link>,
    ]

    expect(elements).toHaveLength(1)
  })
})
