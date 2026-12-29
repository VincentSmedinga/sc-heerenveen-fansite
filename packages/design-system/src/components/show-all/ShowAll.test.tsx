import { act, fireEvent, render, screen } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { Fragment } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { BarList } from '../bar-list/BarList'
import { DataTable } from '../data-table/DataTable'
import { DescriptionList } from '../description-list/DescriptionList'
import { FigureList } from '../figure-list/FigureList'
import { List } from '../list/List'
import { PlayerList } from '../player-list/PlayerList'
import { PredictionList } from '../prediction-list/PredictionList'
import { ShowAll } from './ShowAll'

const rows = ['Alkmaar', 'Breda', 'Coevorden', 'Delft'].map((header, index) => ({ cells: [index], header }))

const list = (shown: number) => (
  <ShowAll moreLabel={`Toon alle ${rows.length} clubs`} shown={shown} total={rows.length}>
    <DataTable caption="De clubs" columns={['Club', 'Gespeeld']} rows={rows} />
  </ShowAll>
)

/** The rows that the style element of the block hides, by the selector it holds. */
const hidden = (container: HTMLElement) => {
  const rule = container.querySelector('style')?.textContent ?? ''
  const selector = /\{\s*(.+?)\s*\{ display: none;/u.exec(rule)?.[1]

  return selector === undefined
    ? []
    : [...container.querySelectorAll(selector)].map((row) => row.querySelector('th')?.textContent)
}

const click = (name: string) => {
  act(() => {
    fireEvent.click(screen.getByRole('button', { name }))
  })
}

describe('ShowAll', () => {
  afterEach(() => {
    delete (Element.prototype as Partial<Element>).scrollIntoView
  })

  it('sends every row from the server, and hides the later ones only on a screen with script', () => {
    const html = renderToStaticMarkup(list(2))

    for (const { header } of rows) {
      expect(html).toContain(header)
    }

    expect(html).toMatch(/<style>@media screen and \(scripting: enabled\) \{ \[data-show-all="[^"&]+"\]/u)
    expect(html).toContain('tbody > tr')
    expect(html).toContain('aria-expanded="false"')
  })

  it('hides the rows after the first ones while it is closed', () => {
    const { container } = render(list(2))

    expect(hidden(container)).toEqual(['Coevorden', 'Delft'])
  })

  it('opens and closes on the button, which says so and changes its name', () => {
    Element.prototype.scrollIntoView = vi.fn()
    const { container } = render(list(2))
    const button = screen.getByRole('button', { name: 'Toon alle 4 clubs' })

    expect(button.getAttribute('aria-expanded')).toBe('false')
    button.focus()
    click('Toon alle 4 clubs')

    expect(button.textContent).toBe('Toon minder')
    expect(button.getAttribute('aria-expanded')).toBe('true')
    expect(document.activeElement).toBe(button)
    expect(hidden(container)).toEqual([])
    expect(Element.prototype.scrollIntoView).not.toHaveBeenCalled()

    click('Toon minder')

    expect(button.getAttribute('aria-expanded')).toBe('false')
    expect(hidden(container)).toEqual(['Coevorden', 'Delft'])
    expect(Element.prototype.scrollIntoView).toHaveBeenCalledWith({ block: 'nearest' })
  })

  it('says its note while closed only, and hides the whole list when no row shows', () => {
    Element.prototype.scrollIntoView = vi.fn()
    const { container } = render(
      <ShowAll closedNote="4 clubs met één punt" moreLabel="Toon alle 4 clubs" shown={0} total={4}>
        <DataTable caption="De clubs" columns={['Club', 'Gespeeld']} rows={rows} />
      </ShowAll>,
    )
    // Everything in the block that the style element hides.
    const gone = () => {
      const rule = container.querySelector('style')?.textContent ?? ''
      const selector = /\{\s*(.+?)\s*\{ display: none;/u.exec(rule)?.[1]

      return selector === undefined ? [] : [...container.querySelectorAll(selector)]
    }

    expect(gone().some((element) => element.querySelector('thead') !== null)).toBe(true)
    expect(gone().some((element) => element.textContent === '4 clubs met één punt')).toBe(false)
    expect(gone().some((element) => element.tagName === 'BUTTON')).toBe(false)
    click('Toon alle 4 clubs')
    expect(screen.queryByText('4 clubs met één punt')).toBeNull()
    expect(gone()).toEqual([])
  })

  it('has the arrow on its button, closed and open, which is not part of its name', () => {
    Element.prototype.scrollIntoView = vi.fn()
    render(list(2))
    const button = screen.getByRole('button', { name: 'Toon alle 4 clubs' })
    const arrow = () => button.querySelector('.hf-icon')

    expect(button.classList.contains('hf-button-expands')).toBe(true)
    expect(arrow()?.getAttribute('aria-hidden')).toBe('true')
    click('Toon alle 4 clubs')
    expect(screen.getByRole('button', { name: 'Toon minder' })).toBe(button)
    expect(arrow()).not.toBeNull()
  })

  it('has no button and hides nothing with as many rows as it shows, or fewer', () => {
    for (const shown of [4, 5]) {
      const { container, unmount } = render(list(shown))

      expect(screen.queryByRole('button', { name: /^Toon alle/u })).toBeNull()
      expect(container.querySelector('style')).toBeNull()
      unmount()
    }
  })

  it('shows the first rows of the order the visitor sorts on', () => {
    const { container } = render(list(2))

    click('Gespeeld')
    expect(hidden(container)).toEqual(['Breda', 'Alkmaar'])

    click('Gespeeld')
    click('Gespeeld')
    expect(hidden(container)).toEqual(['Coevorden', 'Delft'])
  })

  it('hides the later rows of a PredictionList too', () => {
    const items = ['Alkmaar', 'Breda', 'Coevorden'].map((opponent, index) => ({
      match: {
        competition: 'Eredivisie',
        dateTime: '2026-11-29',
        home: true,
        opponent,
        round: `Speelronde ${14 - index}`,
        status: 'scheduled' as const,
        time: 'zo 29 nov',
      },
      prediction: 'Vier spelers',
    }))
    const { container } = render(
      <ShowAll moreLabel="Toon alle 3 wedstrijden" shown={1} total={3}>
        <PredictionList items={items} />
      </ShowAll>,
    )
    const rule = container.querySelector('style')?.textContent ?? ''
    const selector = /\{\s*(.+?)\s*\{ display: none;/u.exec(rule)?.[1] ?? ''

    expect([...container.querySelectorAll(selector)]).toEqual(
      [...container.querySelectorAll('.hf-prediction-list-item')].slice(1),
    )
  })

  it('hides the later rows of a PlayerList, and only on a narrow block when it is `narrow`', () => {
    const players = ['Aken', 'Bakker', 'Cools'].map((surname) => ({ key: surname, surname }))
    const { container } = render(
      <ShowAll moreLabel="Toon alle 3 spelers" narrow shown={1} total={3}>
        <PlayerList players={players} />
      </ShowAll>,
    )
    const rule = container.querySelector('style')?.textContent ?? ''
    const selector = /\{ (\[data-show-all.+?) \{ display: none;/u.exec(rule)?.[1] ?? ''

    expect(rule).toContain('@container hf-show-all (inline-size < 32rem)')
    expect([...container.querySelectorAll(selector)]).toEqual([...container.querySelectorAll('li')].slice(1))
    expect(container.querySelector('.hf-show-all')?.classList.contains('hf-show-all-narrow')).toBe(true)
  })

  it('hides the later items of a List with lines, and none of such a list in a row of a table', () => {
    const items = ['Aken', 'Breda', 'Delft']
    const { container } = render(
      <ShowAll moreLabel="Toon alle 3 wedstrijden" shown={1} total={3}>
        <List aria-label="Wedstrijden" lines role="list">
          {items.map((item) => (
            <List.Item key={item}>{item}</List.Item>
          ))}
        </List>
        <table>
          <tbody>
            <tr>
              <td>
                <List lines role="list">
                  <List.Item>Eerste</List.Item>
                  <List.Item>Tweede</List.Item>
                </List>
              </td>
            </tr>
          </tbody>
        </table>
      </ShowAll>,
    )
    const rule = container.querySelector('style')?.textContent ?? ''
    const selector = /\{ (\[data-show-all.+?) \{ display: none;/u.exec(rule)?.[1] ?? ''

    expect([...container.querySelectorAll(selector)].map((item) => item.textContent)).toEqual(['Breda', 'Delft'])
  })

  it('makes a `narrow` list a container and takes its button away from 32rem', () => {
    const css = readFileSync(join(import.meta.dirname, 'show-all.css'), 'utf8').replaceAll(/\/\*.*?\*\//gsu, '')

    expect(css).toMatch(/\.hf-show-all-narrow \{\s*container-name: hf-show-all;\s*container-type: inline-size;/u)
    expect(css).toMatch(
      /@container hf-show-all \(inline-size >= 32rem\) \{\s*\.hf-show-all-narrow \.hf-show-all-button \{\s*display: none;/u,
    )
  })

  it('has no container rule without `narrow`', () => {
    const { container } = render(list(2))

    expect(container.querySelector('style')?.textContent).not.toContain('@container')
    expect(container.querySelector('.hf-show-all-narrow')).toBeNull()
  })

  it('hides no row on paper, also in a narrow block', () => {
    for (const narrow of [false, true]) {
      const { container, unmount } = render(
        <ShowAll moreLabel="Toon alle 4 clubs" narrow={narrow} shown={2} total={4}>
          <DataTable caption="De clubs" columns={['Club', 'Gespeeld']} rows={rows} />
        </ShowAll>,
      )
      const rule = container.querySelector('style')?.textContent ?? ''

      // One media query around everything, so no rule of the block reaches paper.
      expect(rule.startsWith('@media screen and (scripting: enabled) {')).toBe(true)
      expect(rule.match(/@media/gu)).toHaveLength(1)
      unmount()
    }
  })

  it('has no button on paper', () => {
    const css = readFileSync(join(import.meta.dirname, 'show-all.css'), 'utf8').replaceAll(/\/\*.*?\*\//gsu, '')
    const print = css.slice(css.indexOf('@layer hf.print'))

    expect(print).toMatch(/@media print \{\s*\.hf-show-all \.hf-show-all-button \{\s*display: none;/u)
    // The note goes where the button goes: without script (hidden unless scripting is on) and
    // on paper (#2653).
    expect(css).toMatch(/\n {2}\.hf-show-all \.hf-show-all-note \{\s*display: none;/u)
    expect(css).toMatch(/@media \(scripting: enabled\) \{\s*\.hf-show-all \.hf-show-all-note \{\s*display: block;/u)
    expect(print).toMatch(/\.hf-show-all \.hf-show-all-note \{\s*display: none;/u)
  })

  it('leaves the button out of the image of a card', () => {
    render(list(2))

    const button = screen.getByRole('button', { name: 'Toon alle 4 clubs' })

    expect(button.hasAttribute('data-hf-card-share-skip')).toBe(true)
  })

  it('shows the button only where script is on', () => {
    const css = readFileSync(join(import.meta.dirname, 'show-all.css'), 'utf8').replaceAll(/\/\*.*?\*\//gsu, '')
    const scripted = css.indexOf('@media (scripting: enabled)')

    expect(css.slice(0, scripted)).toMatch(/\.hf-show-all \.hf-show-all-button \{\s*display: none;/u)
    expect(css.slice(scripted)).toMatch(/\.hf-show-all \.hf-show-all-button \{\s*display: inline-block;/u)
  })

  it('counts a row that opens with the matches under it as one row, and hides both', () => {
    const { container } = render(
      <ShowAll moreLabel="Toon alle 3" shown={1} total={3}>
        <table>
          <tbody>
            {['a', 'b', 'c'].map((name) => (
              <Fragment key={name}>
                <tr>
                  <th>{name}</th>
                </tr>
                <tr className="hf-top-scorers-panel">
                  <td>{`matches of ${name}`}</td>
                </tr>
              </Fragment>
            ))}
          </tbody>
        </table>
      </ShowAll>,
    )
    const rule = container.querySelector('style')!.textContent!
    const selector = /\{\s*(.+?)\s*\{ display: none;/u.exec(rule)![1]!

    expect([...container.querySelectorAll(selector)].map((row) => row.textContent)).toEqual([
      'b',
      'matches of b',
      'c',
      'matches of c',
    ])
  })

  it('hides the later rows of a BarList and of a DescriptionList', () => {
    const selected = (container: HTMLElement) => {
      const rule = container.querySelector('style')!.textContent!
      const selector = /\{\s*(\[data-show-all.+?) \{ display: none;/u.exec(rule)![1]!

      return [...container.querySelectorAll(selector)].map((row) => row.textContent)
    }
    const bars = render(
      <ShowAll moreLabel="Toon alle 3" shown={1} total={3}>
        <BarList
          rows={[
            { label: 'Aken', value: 3 },
            { label: 'Breda', value: 2 },
            { label: 'Delft', value: 1 },
          ]}
        />
      </ShowAll>,
    )

    expect(selected(bars.container)).toEqual(['Breda2', 'Delft1'])
    bars.unmount()

    const pairs = render(
      <ShowAll moreLabel="Toon alle 3" shown={2} total={3}>
        <DescriptionList aligned stacked>
          {['Aken', 'Breda', 'Delft'].map((name) => (
            <DescriptionList.Item key={name} term={name}>
              1
            </DescriptionList.Item>
          ))}
        </DescriptionList>
      </ShowAll>,
    )

    expect(selected(pairs.container)).toEqual(['Delft1'])
  })

  it('keeps what comes `later` away while closed, with a button, also when every row shows', () => {
    Element.prototype.scrollIntoView = vi.fn()
    const { container } = render(
      <ShowAll later={<p>Kerngetallen</p>} moreLabel="Toon de cijfers" shown={4} total={4}>
        <DataTable caption="De clubs" columns={['Club', 'Gespeeld']} rows={rows} />
      </ShowAll>,
    )
    const later = () => container.querySelector('.hf-show-all-later')!

    expect(later().textContent).toBe('Kerngetallen')
    expect(container.querySelector('style')!.textContent).toContain('> .hf-show-all-later')
    click('Toon de cijfers')
    expect(container.querySelector('style')).toBeNull()
    expect(later().textContent).toBe('Kerngetallen')
  })

  it('sends what comes `later` from the server', () => {
    const html = renderToStaticMarkup(
      <ShowAll later={<p>Kerngetallen</p>} moreLabel="Toon de cijfers" shown={1} total={1}>
        <FigureList as="ol">{null}</FigureList>
      </ShowAll>,
    )

    expect(html).toContain('Kerngetallen')
    expect(html).toContain('aria-expanded="false"')
  })

  it('hides the later items of a FigureList', () => {
    const { container } = render(
      <ShowAll moreLabel="Toon alle 3 clubs" shown={1} total={3}>
        <FigureList as="ol">
          {['Aa', 'Bb', 'Cc'].map((name) => (
            <FigureList.Item figure={1} key={name}>
              {name}
            </FigureList.Item>
          ))}
        </FigureList>
      </ShowAll>,
    )
    const rule = container.querySelector('style')!.textContent!
    const selector = /\{\s*(.+?)\s*\{ display: none;/u.exec(rule)![1]!

    expect([...container.querySelectorAll(selector)].map((item) => item.textContent)).toEqual(['Bb1', 'Cc1'])
  })
})
