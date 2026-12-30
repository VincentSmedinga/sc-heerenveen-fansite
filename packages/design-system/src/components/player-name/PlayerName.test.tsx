import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { JoinedNames } from './JoinedNames'
import { PlayerName } from './PlayerName'

describe('PlayerName', () => {
  it('is one name in one text, the given name and the surname one space apart', () => {
    const { container } = render(<PlayerName givenName="Jakob" surname="Trenskow" />)

    expect(container.textContent).toBe('Jakob Trenskow')
    expect(container.firstElementChild?.childNodes).toHaveLength(3)
  })

  it('puts the weight on the parts, the given name in its own and the surname in its own', () => {
    const { container } = render(<PlayerName givenName="Joost" surname="van Aken" />)

    expect(container.querySelector('.hf-player-name-given')?.textContent).toBe('Joost')
    expect(container.querySelector('.hf-player-name-surname')?.textContent).toBe('van Aken')
  })

  it('puts a suffix after the surname, one space apart and outside its weight', () => {
    const { container } = render(<PlayerName givenName="Jakob" suffix="(trainer)" surname="Trenskow" />)

    expect(container.textContent).toBe('Jakob Trenskow (trainer)')
    expect(container.querySelector('.hf-player-name-surname')?.textContent).toBe('Trenskow')
    expect(container.querySelector('.hf-player-name-suffix')?.textContent).toBe('(trainer)')
  })

  it('has no strong, b or text for a screen reader only, because the weight is for the eye', () => {
    const { container } = render(<PlayerName givenName="Jakob" surname="Trenskow" />)

    expect(container.querySelector('strong, b, em, i')).toBeNull()
    expect(container.querySelector('.hf-visually-hidden, [aria-hidden], [hidden]')).toBeNull()
    expect(container.querySelector('.hf-player-name')?.textContent).toBe('Jakob Trenskow')
  })

  it('gives only the surname, without a space, when there is no given name', () => {
    const { container } = render(<PlayerName surname="Dinho" />)

    expect(container.textContent).toBe('Dinho')
    expect(container.querySelector('.hf-player-name-given')).toBeNull()
    expect(container.querySelector('.hf-player-name-surname')?.textContent).toBe('Dinho')
  })

  it('takes an empty given name as no given name', () => {
    const { container } = render(<PlayerName givenName="" surname="Dinho" />)

    expect(container.textContent).toBe('Dinho')
    expect(container.querySelector('.hf-player-name-given')).toBeNull()
  })

  it('gives the whole name in the normal weight when the surname is empty', () => {
    const { container } = render(<PlayerName givenName="Jan Paul van Hecke" surname="" />)

    expect(container.textContent).toBe('Jan Paul van Hecke')
    expect(container.querySelector('.hf-player-name-surname')).toBeNull()
    expect(container.querySelector('.hf-player-name-given')?.textContent).toBe('Jan Paul van Hecke')
  })

  it('is a span that keeps the class of the caller and the other attributes', () => {
    const { container } = render(<PlayerName className="extra" givenName="Jakob" id="speler" surname="Trenskow" />)
    const name = container.firstElementChild

    expect(name?.tagName).toBe('SPAN')
    expect(name?.className).toBe('hf-player-name extra')
    expect(name?.id).toBe('speler')
  })

  it('works inside a link, and the link is named by the whole name', () => {
    render(
      <a href="#speler">
        <PlayerName givenName="Jakob" surname="Trenskow" />
      </a>,
    )

    expect(screen.getByRole('link', { name: 'Jakob Trenskow' })).toBeTruthy()
  })

  it('has the same markup as before when there is no shirt number and no line', () => {
    const { container } = render(<PlayerName givenName="Jakob" surname="Trenskow" />)

    expect(container.innerHTML).toBe(
      '<span class="hf-player-name"><span class="hf-player-name-given">Jakob</span> <span class="hf-player-name-surname">Trenskow</span></span>',
    )
  })

  describe('with a shirt number', () => {
    it('puts the number in a column before the name, one space apart, as one line of text', () => {
      const { container } = render(<PlayerName givenName="Joost" shirtNumber={4} surname="van Aken" />)

      expect(container.querySelector('.hf-player-name-number')?.textContent).toBe('4')
      expect(container.querySelector('.hf-player-name-text')?.textContent).toBe('Joost van Aken')
      expect(container.textContent).toBe('4 Joost van Aken')
      expect(container.querySelector('.hf-visually-hidden, [aria-hidden], [hidden]')).toBeNull()
    })

    it('is named by the number and the name together, in a link', () => {
      render(
        <a href="#speler">
          <PlayerName givenName="Joost" shirtNumber={4} surname="van Aken" />
        </a>,
      )

      expect(screen.getByRole('link', { name: '4 Joost van Aken' })).toBeTruthy()
    })

    it('keeps an empty column for null, with no space before the name', () => {
      const { container } = render(<PlayerName shirtNumber={null} surname="Dinho" />)

      expect(container.querySelector('.hf-player-name-number')?.textContent).toBe('')
      expect(container.textContent).toBe('Dinho')
    })

    it('shows the number 0 and does not take it for none', () => {
      const { container } = render(<PlayerName shirtNumber={0} surname="Nul" />)

      expect(container.textContent).toBe('0 Nul')
    })

    it('has no column when the number is left out', () => {
      const { container } = render(<PlayerName surname="Dinho" />)

      expect(container.querySelector('.hf-player-name-number')).toBeNull()
      expect(container.querySelector('.hf-player-name-numbered')).toBeNull()
    })

    it('keeps the class of the caller and the weights of the name', () => {
      const { container } = render(<PlayerName className="extra" givenName="Joost" shirtNumber={4} surname="Aken" />)

      expect(container.firstElementChild?.className).toBe('hf-player-name hf-player-name-numbered extra')
      expect(container.querySelector('.hf-player-name-given')?.textContent).toBe('Joost')
      expect(container.querySelector('.hf-player-name-surname')?.textContent).toBe('Aken')
    })
  })

  describe('with a line behind the name', () => {
    it('puts the children in a line of their own after the name, and the name stays one name', () => {
      const { container } = render(
        <PlayerName givenName="Robin" surname="van Persie">
          34 wedstrijden, 1,85 punten per wedstrijd
        </PlayerName>,
      )

      expect(container.querySelector('.hf-player-name-meta')?.textContent).toBe(
        '34 wedstrijden, 1,85 punten per wedstrijd',
      )
      expect(container.querySelector('.hf-player-name-given')?.textContent).toBe('Robin')
      expect(container.querySelector('.hf-player-name-surname')?.textContent).toBe('van Persie')
      expect(container.textContent).toBe('Robin van Persie 34 wedstrijden, 1,85 punten per wedstrijd')
      expect(container.querySelector('.hf-visually-hidden, [aria-hidden], [hidden]')).toBeNull()
    })

    it('has no line when there are no children, or only an empty one', () => {
      const { container, rerender } = render(<PlayerName surname="Dinho">{null}</PlayerName>)

      expect(container.querySelector('.hf-player-name-meta')).toBeNull()

      rerender(<PlayerName surname="Dinho">{false}</PlayerName>)

      expect(container.querySelector('.hf-player-name-meta')).toBeNull()
    })

    it('goes with a shirt number: the line is in the column of the name, not under the number', () => {
      const { container } = render(
        <PlayerName shirtNumber={9} surname="Dinho">
          3e seizoen
        </PlayerName>,
      )

      expect(container.querySelector('.hf-player-name-text .hf-player-name-meta')?.textContent).toBe('3e seizoen')
      expect(container.querySelector('.hf-player-name-number .hf-player-name-meta')).toBeNull()
      expect(container.textContent).toBe('9 Dinho 3e seizoen')
    })
  })

  describe('with the line behind the name, `lineBehind`', () => {
    it('keeps number, name and line one text, without hidden text', () => {
      const { container } = render(
        <PlayerName givenName="Jakob" lineBehind shirtNumber={9} surname="Trenskow">
          3e seizoen
        </PlayerName>,
      )

      expect(container.firstElementChild?.classList.contains('hf-player-name-behind')).toBe(true)
      expect(container.querySelector('.hf-player-name-line > .hf-player-name-meta')?.textContent).toBe('3e seizoen')
      expect(container.textContent).toBe('9 Jakob Trenskow 3e seizoen')
      expect(container.querySelector('.hf-visually-hidden, [aria-hidden], [hidden]')).toBeNull()
    })

    it('stands outside the link, so the link is named by the name alone, with and without a flag', () => {
      const { rerender } = render(
        <PlayerName country="NL" givenName="Jakob" href="/speler" lineBehind shirtNumber={9} surname="Trenskow">
          3e seizoen
        </PlayerName>,
      )

      expect(screen.getByRole('link', { name: 'Jakob Trenskow' })).toBeDefined()

      rerender(
        <PlayerName href="/speler" lineBehind surname="Dinho">
          1e seizoen
        </PlayerName>,
      )

      expect(screen.getByRole('link', { name: 'Dinho' })).toBeDefined()
    })

    it('puts the flag in a place of its own, in the column of the name', () => {
      const { container } = render(
        <PlayerName country="NL" lineBehind shirtNumber={9} surname="Dinho">
          1e seizoen
        </PlayerName>,
      )

      expect(
        container.querySelector('.hf-player-name-line-flagged > .hf-player-name-flag > img.hf-flag'),
      ).not.toBeNull()
    })

    it('indents nothing where nobody has a flag, and has no line without children', () => {
      const { container } = render(<PlayerName lineBehind shirtNumber={9} surname="Dinho" />)

      expect(container.querySelector('.hf-player-name-line')).not.toBeNull()
      expect(container.querySelector('.hf-player-name-line-flagged, .hf-player-name-meta')).toBeNull()
    })
  })
})

describe('PlayerName with a country', () => {
  it('puts the flag between the shirt number and the name, with the name of the country as its text', () => {
    const { container } = render(<PlayerName country="NL" givenName="Jakob" shirtNumber={9} surname="Trenskow" />)
    const flag = screen.getByRole('img', { name: 'Nederland' })

    expect(flag.getAttribute('src')).toMatch(/^data:image\/svg\+xml,/u)
    expect([...(container.firstElementChild?.children ?? [])].map((child) => child.className)).toEqual([
      'hf-player-name-number',
      'hf-flag',
      'hf-player-name-text',
    ])
    // The number, the country and the name, one space apart, in that order.
    expect(container.textContent?.replace(/\s+/gu, ' ')).toBe('9 Jakob Trenskow')
  })

  it('takes a code in small letters too', () => {
    render(<PlayerName country="be" surname="Dinho" />)

    expect(screen.getByRole('img', { name: 'België' })).toBeDefined()
  })

  it('has no image, but an empty place of its own, for a player without a country among others who have one', () => {
    const { container } = render(<PlayerName country={null} givenName="Jakob" shirtNumber={9} surname="Trenskow" />)

    expect(screen.queryByRole('img')).toBeNull()
    expect(container.querySelector('span.hf-flag')?.childNodes).toHaveLength(0)
    expect(container.textContent).toBe('9 Jakob Trenskow')
  })

  it('draws a simplified flag for a country whose real flag is too heavy, as an image like the others', () => {
    const { container } = render(<PlayerName country="BR" shirtNumber={9} surname="Dinho" />)

    expect(screen.getByRole('img', { name: 'Brazilië' }).getAttribute('src')).toMatch(/^data:image\/svg\+xml,/u)
    expect(container.querySelector('span.hf-flag')).toBeNull()
  })

  it('shows the code of a country without a drawing in a frame, with the name of the country as its text', () => {
    const { container } = render(<PlayerName country="kz" shirtNumber={9} surname="Dinho" />)
    const frame = screen.getByRole('img', { name: 'Kazachstan' })

    expect(frame.tagName).toBe('SPAN')
    expect(frame.className).toBe('hf-flag hf-flag-code')
    expect(frame.textContent).toBe('KZ')
    expect(container.querySelector('img')).toBeNull()
    expect([...(container.firstElementChild?.children ?? [])].map((child) => child.className)).toEqual([
      'hf-player-name-number',
      'hf-flag hf-flag-code',
      'hf-player-name-text',
    ])
  })

  it('has an empty place, and never a broken image, for a code that is not a country', () => {
    const { container } = render(<PlayerName country="ZZ" shirtNumber={9} surname="Dinho" />)

    expect(container.querySelector('img')).toBeNull()
    expect(screen.queryByRole('img')).toBeNull()
    expect(container.querySelector('span.hf-flag')?.childNodes).toHaveLength(0)
  })

  it('has no place for a flag, and the markup it had, without a country', () => {
    const { container } = render(<PlayerName givenName="Jakob" shirtNumber={9} surname="Trenskow" />)

    expect(container.querySelector('.hf-flag')).toBeNull()
    expect([...(container.firstElementChild?.children ?? [])].map((child) => child.className)).toEqual([
      'hf-player-name-number',
      'hf-player-name-text',
    ])
  })

  it('shows the flag without a shirt number too, before the name', () => {
    const { container } = render(<PlayerName country="DE" surname="Dinho" />)

    expect(screen.getByRole('img', { name: 'Duitsland' })).toBeDefined()
    expect(container.querySelector('.hf-player-name-number')).toBeNull()
    expect(container.textContent?.trim()).toBe('Dinho')
  })

  describe('with an address', () => {
    it('makes the whole name one link, named by the name alone', () => {
      render(<PlayerName givenName="Jakob" href="/spelers/jakob-trenskow" surname="Trenskow" />)

      const link = screen.getByRole('link', { name: 'Jakob Trenskow' })

      expect(link.getAttribute('href')).toBe('/spelers/jakob-trenskow')
    })

    it('has the flag in the link as decoration and the shirt number outside it', () => {
      const { container } = render(
        <PlayerName country="NL" givenName="Jakob" href="/spelers/jakob-trenskow" shirtNumber={9} surname="Trenskow" />,
      )
      const link = screen.getByRole('link', { name: 'Jakob Trenskow' })

      expect(link.querySelector('img')?.getAttribute('alt')).toBe('')
      expect(link.textContent).toBe('Jakob Trenskow')
      expect(container.querySelector('.hf-player-name-number')?.closest('a')).toBeNull()
    })

    it('hides the code of a country without a drawing from a screen reader inside the link', () => {
      render(<PlayerName country="KZ" givenName="Jakob" href="#x" surname="Trenskow" />)

      expect(screen.getByRole('link', { name: 'Jakob Trenskow' })).toBeTruthy()
      expect(screen.queryByRole('img')).toBeNull()
    })

    it('is plain text without one', () => {
      render(<PlayerName givenName="Jakob" surname="Trenskow" />)

      expect(screen.queryByRole('link')).toBeNull()
    })
  })
})

describe('JoinedNames', () => {
  const names = ['Proefmans', 'Testdorp', 'Nepstra'].map((surname) => ({
    key: surname,
    name: <PlayerName href={`#${surname}`} surname={surname} />,
  }))

  it('puts a comma between the names, and none after the last', () => {
    const { container } = render(<JoinedNames names={names} />)

    expect(container.textContent).toBe('Proefmans, Testdorp, Nepstra')
  })

  it('keeps each comma with the name before it, and the space outside, so the line breaks after the comma', () => {
    const { container } = render(<JoinedNames names={names} />)
    const joined = [...container.querySelectorAll('.hf-joined-name')]

    expect(joined.map((name) => name.textContent)).toEqual(['Proefmans,', 'Testdorp,'])
    expect(joined[0]?.nextSibling?.textContent).toBe(' ')
    expect(container.lastElementChild?.className).toBe('hf-player-name')
  })

  it('keeps what closes the sentence with the last name', () => {
    const { container } = render(<JoinedNames end="." names={names} />)

    expect(container.textContent).toBe('Proefmans, Testdorp, Nepstra.')
    expect(container.lastElementChild?.className).toBe('hf-joined-name')
    expect(container.lastElementChild?.textContent).toBe('Nepstra.')
  })
})
