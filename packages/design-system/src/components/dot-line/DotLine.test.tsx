import { render } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { Dot, DotLine, dotted } from './DotLine'

const css = readFileSync(join(import.meta.dirname, 'dot-line.css'), 'utf8')

describe('DotLine', () => {
  it('has a plain space between two parts and no dot character, so no dot can begin or end a line', () => {
    const { container } = render(<DotLine parts={['Eredivisie', 'Speelronde 18']} />)

    expect(container.textContent).toBe('Eredivisie Speelronde 18')
    expect(container.querySelectorAll('.hf-dot')).toHaveLength(1)
    expect([...container.children].map((child) => child.className)).toEqual(['hf-dot-part', 'hf-dot', 'hf-dot-part'])
  })

  it('writes what a screen reader hears after each part but the last', () => {
    const { container } = render(<DotLine parts={['een', 'twee', 'drie']} spoken="," />)

    expect(container.textContent).toBe('een, twee, drie')
    expect([...container.querySelectorAll('.hf-visually-hidden')].map((mark) => mark.textContent)).toEqual([',', ','])
  })

  it('splits a text at its dots, and leaves a text without one as it is', () => {
    const { container } = render(<p>{dotted('9 gewonnen · 15 gelijk · 52 verloren')}</p>)

    expect(container.querySelectorAll('.hf-dot-part')).toHaveLength(3)
    expect(dotted('Verdediger')).toBe('Verdediger')
  })

  it('passes a class on to the dot', () => {
    const { container } = render(<Dot className="hf-meta" />)

    expect(container.firstElementChild?.className).toBe('hf-dot hf-meta')
  })

  it('draws the dot in the background of the space, which also prints, and keeps a part in one piece', () => {
    expect(css).toMatch(/\.hf-dot \{[^}]*radial-gradient\(closest-side, currentcolor/u)
    expect(css).toMatch(/print-color-adjust: exact/u)
    expect(css).toMatch(/\.hf-dot-part \{[^}]*display: inline-block;\s*max-inline-size: 100%;/u)
  })

  it('keeps the dot in forced colours, where a browser leaves out a gradient', () => {
    const forced = css.slice(css.indexOf('@media (forced-colors: active)'))

    expect(forced).toMatch(/\.hf-dot \{\s*color: CanvasText;/u)
    expect(forced).toContain('forced-color-adjust: none;')
  })
})
