import { render } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { filledIconNames, Icon, iconNames } from './Icon'

// The CSS is read as text: jsdom doesn't apply rules in a cascade layer.
const css = readFileSync(join(import.meta.dirname, 'icon.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')

const draw = (element: React.ReactElement) => render(element).container.querySelector('svg')

describe('Icon', () => {
  it.each(iconNames)(
    'draws %s as an svg that assistive technology skips, in the colour of the text around it',
    (name) => {
      const { container } = render(<Icon name={name} />)
      const icon = container.querySelector('svg')

      expect(container.children).toHaveLength(1)
      expect(icon?.getAttribute('class')).toBe(name === 'winner-mark' ? 'hf-icon hf-icon-winner-mark' : 'hf-icon')
      expect(icon?.getAttribute('aria-hidden')).toBe('true')
      expect(icon?.getAttribute('focusable')).toBe('false')
      expect(icon?.getAttribute('stroke')).toBe('currentColor')
      expect(icon?.getAttribute('fill')).toBe('none')
      expect(icon?.textContent).toBe('')
    },
  )

  it.each(iconNames)('draws %s in the code: shapes only, nothing that points to another file or address', (name) => {
    const icon = draw(<Icon name={name} />)
    const shapes = [...(icon?.querySelectorAll('*') ?? [])].map((element) => element.tagName)

    expect(shapes.length).toBeGreaterThan(0)
    // The football also groups its shapes and clips them, with a clip of its own in the svg.
    expect(shapes.every((tagName) => ['circle', 'clipPath', 'g', 'path'].includes(tagName))).toBe(true)
    expect(icon?.outerHTML).not.toMatch(/(href|src)=|https?:|url\((?!#)/)
  })

  it('draws every icon in one style: a line of the same width with round ends and corners', () => {
    for (const name of iconNames) {
      const icon = draw(<Icon name={name} />)

      expect(icon?.getAttribute('stroke-width'), name).toBe('1.5')
      expect(icon?.getAttribute('stroke-linecap'), name).toBe('round')
      expect(icon?.getAttribute('stroke-linejoin'), name).toBe('round')
      expect(icon?.getAttribute('viewBox'), name).toBe('0 0 16 16')
    }
  })

  it('gives every icon a size of its own of 1em, for a page without the style sheet', () => {
    for (const name of iconNames) {
      const icon = draw(<Icon name={name} />)

      expect(icon?.getAttribute('width'), name).toBe('1em')
      expect(icon?.getAttribute('height'), name).toBe('1em')
    }
  })

  it.each(['house', 'moon', 'sun'] as const)(
    'draws %s filled in the colour of the text, with the same shapes as the line',
    (name) => {
      const line = draw(<Icon name={name} />)
      const filled = draw(<Icon appearance="filled" name={name} />)

      expect(filled?.getAttribute('fill')).toBe('currentColor')
      expect(filled?.getAttribute('stroke')).toBe('currentColor')
      expect(filled?.innerHTML).toBe(line?.innerHTML)
    },
  )

  it('draws the bus filled with its window open, without the lights of the line drawing', () => {
    const paths = (appearance: 'filled' | 'line') => [
      ...(draw(<Icon appearance={appearance} name="bus" />)?.querySelectorAll('path') ?? []),
    ]
    const line = paths('line').map((path) => path.getAttribute('d'))
    const filled = paths('filled')
    const lights = 'M5.75 10h.01M10.25 10h.01'

    expect(line).toContain(lights)
    expect(filled.map((path) => path.getAttribute('d'))).toEqual(line.filter((d) => d !== lights))
    // The body and the window in one path: even-odd leaves the window out of the fill.
    expect(filled[0]?.getAttribute('fill-rule')).toBe('evenodd')
    expect(draw(<Icon appearance="filled" name="bus" />)?.getAttribute('fill')).toBe('currentColor')
  })

  it('never draws the mark of an Uitblinker under 1rem, where its leaf would read as a blot', () => {
    expect(css).toMatch(/\.hf-icon-winner-mark \{\s*min-block-size: 1rem;\s*min-inline-size: 1rem;/)
  })

  it('keeps the roof of the house a line in the filled drawing', () => {
    const roof = draw(<Icon appearance="filled" name="house" />)?.querySelectorAll('path')[1]

    expect(roof?.getAttribute('fill')).toBe('none')
  })

  it('turns the house and the bus 8 degrees, and no other icon', () => {
    const turned = iconNames.filter((name) => draw(<Icon name={name} />)?.querySelector('[transform="rotate(8 8 8)"]'))

    expect(turned).toEqual(['bus', 'house'])
  })

  it('has a filled drawing only for the bus, the house, the moon and the sun', () => {
    const elements = [
      // @ts-expect-error An arrow has no filled drawing.
      <Icon appearance="filled" name="arrow-right" />,
    ]

    expect(elements).toHaveLength(1)
    expect(filledIconNames).toEqual(['bus', 'house', 'moon', 'sun'])
  })
})

describe('the CSS of the icons', () => {
  it('sets no colour, so the icon has the colour of the text around it also under the mouse and with the focus', () => {
    expect(css).not.toMatch(/(^|[;{\s])(color|fill|stroke)\s*:/)
  })

  it('does not move the icon', () => {
    expect(css).not.toMatch(/transition|animation|transform|:hover/)
  })

  it('makes the icon in a button larger and not heavier: the line has the same thickness in em as in a link', () => {
    expect(css).toMatch(/button \.hf-icon\s*\{[^}]*--hf-icon-size: 1;/)
    expect(css).not.toMatch(/button \.hf-icon\s*\{[^}]*(stroke-width|--hf-icon-line)/)
    expect(css).toMatch(/stroke-width: calc\(var\(--hf-icon-line\) \/ var\(--hf-icon-size\) \* 16\)/)
  })

  it('sizes the icon relative to the text, and keeps the icon with its word on one line', () => {
    expect(css).toMatch(/--hf-icon-size: 0\.875;/)
    expect(css).toMatch(/inline-size: calc\(var\(--hf-icon-size\) \* 1em\)/)
    expect(css).toMatch(/\.hf-icon-head,\s*\.hf-icon-tail\s*\{\s*white-space: nowrap/)
  })

  it('lets the word with the icon break when it does not fit on a line of its own, so the icon stays inside', () => {
    expect(css).toMatch(/\.hf-icon-word\s*\{\s*overflow-wrap: anywhere;/)
  })
})
