import { render } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { Time } from './Time'

describe('Time', () => {
  it('is a time element with the date for machines and the text for people', () => {
    const { container } = render(<Time dateTime="2026-10-24">24 oktober 2026</Time>)
    const time = container.firstElementChild

    expect(time?.tagName).toBe('TIME')
    expect(time?.getAttribute('datetime')).toBe('2026-10-24')
    expect(time?.textContent).toBe('24 oktober 2026')
  })

  it('has no class of its own, so it takes the style of its surroundings', () => {
    const { container } = render(<Time dateTime="2026-10-24">24 oktober 2026</Time>)

    expect(container.firstElementChild?.hasAttribute('class')).toBe(false)
  })

  it('keeps the other attributes', () => {
    const { container } = render(
      <Time className="extra" dateTime="2026-10-24">
        24 oktober 2026
      </Time>,
    )

    expect(container.firstElementChild?.className).toBe('extra')
  })

  // What a screen reader gets: the text without what is hidden from it.
  const spoken = (element: Element) => {
    const copy = element.cloneNode(true) as Element
    copy.querySelectorAll('[aria-hidden="true"]').forEach((hidden) => hidden.remove())

    return copy.textContent
  }

  // What is on screen: the text without what is hidden from the eye.
  const seen = (element: Element) => {
    const copy = element.cloneNode(true) as Element
    copy.querySelectorAll('.hf-visually-hidden').forEach((hidden) => hidden.remove())

    return copy.textContent
  }

  it.each([
    ['ma', 'maandag'],
    ['di', 'dinsdag'],
    ['wo', 'woensdag'],
    ['do', 'donderdag'],
    ['vr', 'vrijdag'],
    ['za', 'zaterdag'],
    ['zo', 'zondag'],
  ])('gives a screen reader the full day for "%s" before a time, once, and shows the short one', (short, full) => {
    const { container } = render(<Time dateTime="2026-12-16T13:05:00Z">{`${short} 14:05`}</Time>)
    const time = container.firstElementChild!

    expect(spoken(time)).toBe(`${full} 14:05`)
    expect(seen(time)).toBe(`${short} 14:05`)
  })

  it('finds the day before a time after other words too', () => {
    const { container } = render(<Time dateTime="2026-12-16T13:05:00Z">{'op wo\u00a014:05'}</Time>)

    expect(spoken(container.firstElementChild!)).toBe('op woensdag\u00a014:05')
  })

  it.each(['za 21 nov 20:00', 'wo 21 okt', '12 dec 2026', '13:28', 'Enzo 14:05', 'vanavond om 20:00'])(
    'leaves "%s" as it is',
    (text) => {
      const { container } = render(<Time dateTime="2026-12-16">{text}</Time>)

      expect(container.firstElementChild?.innerHTML).toBe(text)
    },
  )

  // The story "Weekdag voor een tijd" copies the line, but only in Chromium. Safari needs the
  // prefix, so a test reads the CSS for both.
  it('keeps the full day out of a copy, also in Safari', () => {
    const css = readFileSync(join(import.meta.dirname, 'time.css'), 'utf8')

    expect(css).toContain('time > .hf-visually-hidden {')
    expect(css).toContain('-webkit-user-select: none;')
    expect(css).toMatch(/^\s+user-select: none;$/m)
    expect(readFileSync(join(import.meta.dirname, '../../index.css'), 'utf8')).toContain(
      "@import url('./components/time/time.css');",
    )
  })

  it('needs a dateTime', () => {
    // @ts-expect-error A time without a date or a time for machines is plain text.
    const element = <Time>24 oktober 2026</Time>

    expect(element).toBeTruthy()
  })
})
