import { render } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { contrast, role } from '../../tokens/colourRoles'
import { Icon } from '../icon/Icon'
import { MatchEventIcon } from '../match-event-icon/MatchEventIcon'
import { TableColumnIcon } from '../table-column-icon/TableColumnIcon'

// The CSS is read as text: jsdom doesn't apply rules in a cascade layer.
const read = (file: string) =>
  readFileSync(join(import.meta.dirname, file), 'utf8').replaceAll(/\/\*[\s\S]*?\*\//gu, '')
const css = read('football.css')

const paths = (element: React.ReactElement) =>
  [...render(element).container.querySelectorAll('path')].map((path) => path.outerHTML)

describe('Football', () => {
  it('is the same drawing in Icon as in the goals column, without a surface', () => {
    const { container } = render(<Icon name="ball" />)

    expect(paths(<Icon name="ball" />)).toEqual(paths(<TableColumnIcon name="goals" />))
    expect(container.querySelector('.hf-football-surface')).toBeNull()
    expect(container.querySelector<SVGElement>('.hf-football-rim')?.getAttribute('style')).toBeNull()
    expect(read('../icon/icon.css')).toMatch(/\.hf-icon \{[^}]*--hf-football-colour: currentcolor;/u)
  })

  it('gives every ball a clip of its own, over Icon and the tables', () => {
    const { container } = render(
      <>
        <Icon name="ball" />
        <Icon name="ball" />
        <TableColumnIcon name="goals" />
      </>,
    )
    const ids = [...container.querySelectorAll('clipPath')].map((clip) => clip.id)

    expect(new Set(ids).size).toBe(3)
    for (const id of ids) expect(container.querySelectorAll(`[clip-path="url(#${id})"]`)).toHaveLength(1)
  })

  // A server component that gets the same element twice renders it once, so two balls would
  // share the id of their clip. jsdom doesn't show that: each icon has to make its own element.
  it('makes a new element for every ball, so a server gives each one its own clip', () => {
    for (const icon of [
      () => Icon({ name: 'ball' }),
      () => MatchEventIcon({ kind: 'goal' }),
      () => MatchEventIcon({ kind: 'own-goal' }),
    ]) {
      expect(icon().props.children).not.toBe(icon().props.children)
    }
  })

  it('takes its lines from --hf-football-colour, with the colour of a heading without it', () => {
    for (const part of ['patches', 'seams', 'rim']) {
      expect(css).toMatch(
        new RegExp(
          `\\.hf-football-${part} \\{[^}]*var\\(--hf-football-colour, var\\(--hf-colour-text-heading\\)\\)`,
          'u',
        ),
      )
    }
    expect(css).toMatch(/\.hf-football-surface \{\s*fill: var\(--hf-colour-background-surface\);/u)
    expect(css).toMatch(/@media \(forced-colors: active\) \{\s*\.hf-football-surface \{\s*fill: Canvas;/u)
  })

  it.each(['light', 'dark'] as const)('has lines that reach 3:1 on its surface and on the page in %s', (theme) => {
    for (const lines of ['text-heading', 'outcome-loss']) {
      for (const surface of ['surface', 'page', 'surface-strong', 'surface-soft', 'surface-warm']) {
        expect(contrast(role(lines)[theme], role(`background-${surface}`)[theme])).toBeGreaterThanOrEqual(3)
      }
    }
  })
})
