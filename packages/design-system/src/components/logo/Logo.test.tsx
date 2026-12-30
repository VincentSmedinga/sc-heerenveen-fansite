import { render, screen } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { Link } from '../link/Link'
import { Logo } from './Logo'

describe('Logo', () => {
  it('is one image, with a name', () => {
    render(<Logo />)

    expect(screen.getByRole('img', { name: 'sc Heerenveen Fansite' })).toBeTruthy()
  })

  it('shows no year, neither in its text nor in its name', () => {
    const { container } = render(<Logo />)

    expect(container.textContent).toBe('sc Heerenveen Fansite')
    expect(screen.getByRole('img').getAttribute('aria-label')).not.toMatch(/sinds|\d{4}/)
  })

  it('hides the drawing of the shield from screen readers and shows the wordmark as text', () => {
    const { container } = render(<Logo />)

    expect(container.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true')
    expect(container.querySelector('.hf-logo-wordmark')?.textContent).toBe('sc Heerenveen Fansite')
  })

  it('names a link around it', () => {
    render(
      <Link href="/">
        <Logo />
      </Link>,
    )

    expect(screen.getByRole('link', { name: 'sc Heerenveen Fansite' }).getAttribute('href')).toBe('/')
  })

  it('gives the shield a size of its own, so it is not as wide as the page without the style sheet', () => {
    const { container } = render(<Logo />)
    const mark = container.querySelector('svg.hf-logo-mark')

    expect(mark?.getAttribute('width')).toBe('48')
    expect(mark?.getAttribute('height')).toBe('48')
  })

  it('gives the shield and its clipping path ids that no other logo on the page has', () => {
    const { container } = render(
      <>
        <Logo />
        <Logo />
      </>,
    )
    const ids = Array.from(container.querySelectorAll('[id]')).map((element) => element.id)

    expect(ids).toHaveLength(4)
    expect(new Set(ids).size).toBe(4)
  })

  it('points the clipping and the copies of the shield at its own ids', () => {
    const { container } = render(<Logo />)
    const shield = container.querySelector('path[id]')?.id
    const field = container.querySelector('clipPath')?.id

    expect(container.querySelector('clipPath use')?.getAttribute('href')).toBe(`#${shield}`)
    expect(container.querySelector('g[clip-path]')?.getAttribute('clip-path')).toBe(`url(#${field})`)
  })

  it('keeps the other attributes and adds a class to its own', () => {
    render(<Logo className="extra" id="logo" />)
    const logo = screen.getByRole('img')

    expect(logo.className).toBe('hf-logo extra')
    expect(logo.id).toBe('logo')
  })

  it('keeps its name when another one is passed in from JavaScript', () => {
    const props = { 'aria-label': 'Iets anders' }
    render(<Logo {...props} />)

    expect(screen.getByRole('img', { name: 'sc Heerenveen Fansite' })).toBeTruthy()
    expect(screen.queryByRole('img', { name: 'Iets anders' })).toBeNull()
  })

  describe('the fluid wordmark', () => {
    const strip = (name: string) => readFileSync(join(import.meta.dirname, name), 'utf8').replace(/\/\*.*?\*\//gs, '')

    it('grows with the width of the screen between a floor and a ceiling, both in rem', () => {
      const tokens = strip('../../tokens/typography.css')

      expect(tokens).toContain('--hf-wordmark-font-size: clamp(1.125rem, 6.667vw - 0.375rem, 2.25rem);')
      expect(tokens).not.toMatch(/--hf-wordmark-font-size: 1\.75rem/)
    })

    it('centres the wordmark beside the shield, as a box of its own and not a line of text', () => {
      const { container } = render(<Logo />)
      const css = strip('logo.css')

      expect(container.querySelector('.hf-logo-wordmark')?.parentElement?.className).toBe('hf-logo')
      expect(css).toMatch(/\.hf-logo \{[^}]*align-items: center;[^}]*display: inline-flex;/s)
    })

    it('keeps the wordmark in one box that may wrap by word, so a zoomed text reflows and is not cut off', () => {
      const css = strip('logo.css')

      expect(css).toMatch(/\.hf-logo-wordmark \{[^}]*flex: 1 1 0;/s)
      // Nothing may stop the wrapping, cut text off or narrow the box below its longest word.
      expect(css).not.toMatch(/white-space|overflow|word-break|min-inline-size|min-width/)
    })

    it('goes under the shield when its longest word does not fit beside it', () => {
      expect(strip('logo.css')).toMatch(/\.hf-logo \{[^}]*flex-wrap: wrap;/s)
    })
  })
})

describe('the wordmark', () => {
  const read = (path: string) => readFileSync(join(import.meta.dirname, '../..', path), 'utf8')

  it('has a weight of 800 and 0.01em between the letters', () => {
    const tokens = read('tokens/typography.css')

    expect(tokens).toContain('--hf-wordmark-font-weight: 800;')
    expect(tokens).toContain('--hf-wordmark-letter-spacing: 0.01em;')
  })

  it.each(['fansite-on-light', 'fansite-on-dark', 'forum-on-light', 'forum-on-dark'])(
    'is drawn that way in logo-%s.svg, without a year',
    (name) => {
      const logo = read(`assets/logo-${name}.svg`)

      expect(logo).toContain('Truculenta 800, width 125,')
      expect(logo).toContain('36px, +0.01em.')
      expect(logo).not.toContain('1998')
      expect(logo).not.toContain('<text')
    },
  )
})
