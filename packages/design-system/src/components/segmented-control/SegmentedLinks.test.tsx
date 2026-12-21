import { render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { measureOptions } from './measure-options'
import { SegmentedLinks } from './SegmentedLinks'

const options = [
  { href: '/wedstrijden/resultaten', label: 'Alle wedstrijden', value: 'all' },
  { href: '/wedstrijden/resultaten?competitie=eredivisie', label: 'Eredivisie', value: 'league' },
] as const

measureOptions()

describe('SegmentedLinks', () => {
  it('is a group with a name, with a link for each option and the look of a segmented control', () => {
    render(<SegmentedLinks label="Welke wedstrijden" options={options} value="all" />)

    expect(screen.getByRole('group', { name: 'Welke wedstrijden' }).className).toBe('hf-segmented-control')
    expect(screen.getAllByRole('link').map((link) => [link.textContent, link.getAttribute('href')])).toEqual([
      ['Alle wedstrijden', '/wedstrijden/resultaten'],
      ['Eredivisie', '/wedstrijden/resultaten?competitie=eredivisie'],
    ])
  })

  it('marks only the link of the value with aria-current', () => {
    render(<SegmentedLinks label="Welke wedstrijden" options={options} value="league" />)

    expect(screen.getByRole('link', { name: 'Alle wedstrijden' }).hasAttribute('aria-current')).toBe(false)
    expect(screen.getByRole('link', { name: 'Eredivisie' }).getAttribute('aria-current')).toBe('page')
  })

  it('draws the icon of an option before its text, filled on the current link, and keeps the name', () => {
    render(
      <SegmentedLinks
        label="Waar we speelden"
        options={[
          { href: '/alle', label: 'Alle', value: 'all' },
          { href: '/thuis', icon: 'house', label: 'Thuis', value: 'home' },
          { href: '/uit', icon: 'bus', label: 'Uit', value: 'away' },
        ]}
        value="home"
      />,
    )
    const iconOf = (name: string) => screen.getByRole('link', { name }).querySelector('svg')

    expect(iconOf('Alle')).toBeNull()
    expect(iconOf('Thuis')?.getAttribute('fill')).toBe('currentColor')
    expect(iconOf('Uit')?.getAttribute('fill')).toBe('none')
    expect(iconOf('Thuis')?.getAttribute('aria-hidden')).toBe('true')
    // The copy of the text in bold, which keeps the width, has the word alone.
    expect(screen.getByRole('link', { name: 'Uit' }).querySelector('[data-label]')?.getAttribute('data-label')).toBe(
      'Uit',
    )
  })

  it('adds the class and the attributes of the caller to the group', () => {
    render(<SegmentedLinks className="extra" data-testid="switch" label="Welke" options={options} value="all" />)

    expect(screen.getByTestId('switch').className).toBe('hf-segmented-control extra')
  })

  it('has the compact letters when asked, and keeps the standard height', () => {
    render(<SegmentedLinks compact label="Welke wedstrijden" options={options} value="league" />)

    expect(screen.getByRole('group', { name: 'Welke wedstrijden' }).className).toBe(
      'hf-segmented-control hf-segmented-compact',
    )
  })

  it('places the thumb under the current link, and has the small size when asked', () => {
    render(<SegmentedLinks label="Welke wedstrijden" options={options} size="small" value="league" />)
    const group = screen.getByRole('group', { name: 'Welke wedstrijden' })

    expect(group.style.getPropertyValue('--hf-segmented-x')).toBe('80px')
    expect(group.style.getPropertyValue('--hf-segmented-width')).toBe('80px')
    expect(group.hasAttribute('data-placed')).toBe(true)
    expect(group.className).toBe('hf-segmented-control hf-size-small')
  })

  it('leaves the thumb out when no link is current', () => {
    render(<SegmentedLinks label="Welke wedstrijden" options={options} value="other" />)

    expect(screen.getByRole('group').hasAttribute('data-placed')).toBe(false)
    expect(screen.getAllByRole('link').every((link) => !link.hasAttribute('aria-current'))).toBe(true)
  })

  it('wraps the text of a link in the label that keeps the width of the bold text', () => {
    render(<SegmentedLinks label="Welke wedstrijden" options={options} value="all" />)

    expect(screen.getByRole('link', { name: 'Eredivisie' }).innerHTML).toBe(
      '<span class="hf-segmented-label" data-label="Eredivisie">Eredivisie</span>',
    )
  })

  it('leaves the style of the caller in place', () => {
    render(<SegmentedLinks label="Welke" options={options} style={{ color: 'red' }} value="all" />)

    expect(screen.getByRole('group').style.color).toBe('red')
  })

  afterEach(() => {
    Reflect.deleteProperty(HTMLElement.prototype, 'scrollTo')
    Reflect.deleteProperty(HTMLElement.prototype, 'scrollWidth')
    Reflect.deleteProperty(HTMLElement.prototype, 'clientWidth')
  })

  it('scrolls the link of the value to the middle of a row that is wider than the group', () => {
    const scrollTo = vi.fn()

    Object.defineProperty(HTMLElement.prototype, 'scrollTo', { configurable: true, value: scrollTo })
    Object.defineProperty(HTMLElement.prototype, 'scrollWidth', { configurable: true, get: () => 240 })
    Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, get: () => 100 })

    render(<SegmentedLinks label="Welke wedstrijden" options={options} value="league" />)

    // The second link is at 80px, 80px wide: its middle, 120px, goes to the middle of 100px.
    expect(scrollTo).toHaveBeenCalledWith({ behavior: 'instant', left: 70 })
  })
})
