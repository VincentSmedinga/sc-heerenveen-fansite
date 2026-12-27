import { screen } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { render } from '../../test-dots'
import { PlayerList } from './PlayerList'

describe('PlayerList', () => {
  it('shows the family name, then the rest after a comma, and links a player who has a page', () => {
    render(
      <PlayerList
        players={[
          {
            facts: 'Verdediger · 2013–2017',
            href: '/spelers/joost-van-aken',
            key: '1',
            rest: 'Joost van',
            surname: 'Aken',
          },
          { key: '2', surname: 'Dinho' },
        ]}
      />,
    )

    const link = screen.getByRole('link', { name: 'Aken, Joost van' })

    expect(link.getAttribute('href')).toBe('/spelers/joost-van-aken')
    expect(link.querySelector('.hf-player-list-surname')?.textContent).toBe('Aken')
    expect(document.querySelector('.hf-player-list-facts')?.textContent).toBe('Verdediger · 2013–2017')
    expect(screen.queryByRole('link', { name: 'Dinho' })).toBeNull()
    expect(screen.getByText('Dinho').className).toBe('hf-player-list-surname')
  })

  it('shows the given name first, as one name, when the order is given-first', () => {
    render(
      <PlayerList
        order="given-first"
        players={[
          { facts: 'Doelman · 2019/20', href: '/spelers/joost-van-aken', key: '1', rest: 'Joost', surname: 'van Aken' },
        ]}
      />,
    )

    const link = screen.getByRole('link', { name: 'Joost van Aken' })

    expect(link.getAttribute('href')).toBe('/spelers/joost-van-aken')
    expect(link.querySelector('.hf-player-list-surname')).toBeNull()
    expect(document.querySelector('.hf-player-list-facts')?.textContent).toBe('Doelman · 2019/20')
  })

  it('has three columns from 48rem when it is asked for, and two otherwise', () => {
    const players = [{ key: '1', surname: 'Aken' }]
    const { container, rerender } = render(<PlayerList columns={3} players={players} />)

    expect(container.querySelector('ul')?.classList.contains('hf-player-list-three')).toBe(true)

    rerender(<PlayerList players={players} />)
    expect(container.querySelector('ul')?.classList.contains('hf-player-list-three')).toBe(false)

    const css = readFileSync(join(import.meta.dirname, 'player-list.css'), 'utf8').replaceAll(/\/\*.*?\*\//gsu, '')

    expect(css).toMatch(
      /@container hf-player-list \(inline-size >= 48rem\) \{\s*\.hf-player-list-three \{\s*columns: 3;/u,
    )
  })
})

describe('player-list.css on paper', () => {
  const css = readFileSync(join(import.meta.dirname, 'player-list.css'), 'utf8').replaceAll(/\/\*.*?\*\//gsu, '')
  const paper = css.slice(css.indexOf('@layer hf.print'))

  it('is no size container, so Firefox breaks the list over the sheets instead of leaving names out', () => {
    expect(paper).toMatch(/\.hf-player-list-container \{\s*container-type: normal;\s*\}/u)
  })

  it('stands its rows three across as inline blocks, as WebKit prints no columns', () => {
    expect(paper).toMatch(/\.hf-player-list \{\s*columns: auto;\s*\}/u)
    expect(paper).toMatch(
      /\.hf-player-list-row \{\s*box-sizing: border-box;\s*display: inline-grid;\s*inline-size: 33\.33%;\s*overflow-wrap: anywhere;\s*padding-inline-end: var\(--hf-space-m\);\s*vertical-align: top;\s*\}/u,
    )
  })
})
