import { act, render, screen } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { DataTable } from '../data-table/DataTable'
import { paperTextShare, TableScroll } from './TableScroll'

// jsdom has no layout and no ResizeObserver, so the test gives the widths and calls the
// observer itself.
const observers: (() => void)[] = []

const stubLayout = (scrollWidth: number, clientWidth: number) => {
  vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(scrollWidth)
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(clientWidth)
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(callback: () => void) {
        observers.push(callback)
      }

      disconnect() {}

      observe() {}
    },
  )
}

const block = (
  <TableScroll className="hf-table-container" label="De tegenstanders">
    <table />
  </TableScroll>
)

describe('TableScroll', () => {
  afterEach(() => {
    observers.length = 0
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('can take the focus, with the name of the table, without JavaScript', () => {
    expect(renderToStaticMarkup(block)).toBe(
      '<div class="hf-table-container hf-table-scroll" aria-label="De tegenstanders" role="group" tabindex="0"><table></table></div>',
    )
  })

  it('takes the focus while the table is wider than the block', () => {
    stubLayout(400, 300)
    render(block)

    act(() => observers.forEach((notify) => notify()))
    expect(screen.getByRole('group', { name: 'De tegenstanders' }).tabIndex).toBe(0)
  })

  it('takes no focus and no name while the table fits', () => {
    stubLayout(300, 300)
    const { container } = render(block)

    act(() => observers.forEach((notify) => notify()))
    expect(screen.queryByRole('group')).toBeNull()
    expect(container.querySelector('[tabindex]')).toBeNull()
    expect(container.querySelector('.hf-table-scroll > table')).not.toBeNull()
  })

  // A block round a table of this class that does not fit, and what each of its measures saw.
  const measure = (table: string) => {
    stubLayout(400, 300)
    const { container } = render(
      <TableScroll className="hf-table-container" label="De clubs">
        <table className={table} />
      </TableScroll>,
    )
    const scroller = container.querySelector<HTMLElement>('.hf-table-scroll')!
    const measured: { anchor: string; measuring: boolean }[] = []

    vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockImplementation(function (this: HTMLElement) {
      const measuring = this.hasAttribute('data-measuring')
      measured.push({ anchor: document.documentElement.style.overflowAnchor, measuring })

      // A browser moves a block back when what it holds gets narrower.
      if (measuring) {
        this.scrollLeft = 0
      }

      return 400
    })
    scroller.scrollLeft = 80
    const before = scroller.outerHTML

    act(() => observers.forEach((notify) => notify()))

    return { before, measured, scroller }
  }

  it('measures a table with columns that stay without them too, and leaves all as it was', () => {
    const { before, measured, scroller } = measure('hf-data-table-sticky')

    expect(measured).toEqual([
      { anchor: '', measuring: false },
      { anchor: 'none', measuring: true },
    ])
    expect(document.documentElement.style.overflowAnchor).toBe('')
    expect(scroller.scrollLeft).toBe(80)
    expect(scroller.outerHTML).toBe(before)
  })

  it('measures a table without such columns as it is', () => {
    expect(measure('hf-data-table').measured).toEqual([{ anchor: '', measuring: false }])
  })

  describe('with a button that takes the focus', () => {
    // The names stay from 0 to 100, the block ends at 300, and the button, 24 wide with a ring
    // of 5 pixels, starts at `left`.
    const focusHeader = ({ keyboard, left, stays = true }: { keyboard: boolean; left: number; stays?: boolean }) => {
      render(
        <TableScroll className="hf-table-container" label="De clubs">
          <table>
            <thead>
              <tr>
                <th style={stays ? { position: 'sticky' } : undefined}>
                  <button type="button">Club</button>
                </th>
                <th>
                  <button style={{ outlineOffset: '2px', outlineStyle: 'solid', outlineWidth: '3px' }} type="button">
                    punten
                  </button>
                </th>
              </tr>
            </thead>
          </table>
        </TableScroll>,
      )

      const scroller = screen.getByRole('group', { name: 'De clubs' })
      const [club, points] = screen.getAllByRole('button') as [HTMLButtonElement, HTMLButtonElement]
      const box = (start: number, end: number) => () => ({ left: start, right: end }) as DOMRect

      scroller.getBoundingClientRect = box(0, 300)
      club.closest('th')!.getBoundingClientRect = box(0, 100)
      points.getBoundingClientRect = box(left, left + 24)
      vi.spyOn(points, 'matches').mockReturnValue(keyboard)
      scroller.scrollLeft = 200
      act(() => points.focus())

      return { club, scroller }
    }

    it.each([
      // Under the names: back until the start of the button is at their edge.
      { left: 80, scrollLeft: 175 },
      // Past the end of the block: on until the end of the button is in it.
      { left: 290, scrollLeft: 219 },
      // Beside the names and inside the block: nothing moves.
      { left: 150, scrollLeft: 200 },
    ])('scrolls a button at $left clear of it when the keyboard focuses it', ({ left, scrollLeft }) => {
      expect(focusHeader({ keyboard: true, left }).scroller.scrollLeft).toBe(scrollLeft)
    })

    it('leaves the table for a press of the mouse, so the click is not lost', () => {
      expect(focusHeader({ keyboard: false, left: 80 }).scroller.scrollLeft).toBe(200)
    })

    it.each([
      // Half past the end of the block, where a browser leaves it: on until its ring is in too.
      { left: 290, scrollLeft: 219 },
      // Half before the start of the block: back until the ring is in.
      { left: -10, scrollLeft: 185 },
      // Inside the block, ring and all: nothing moves.
      { left: 100, scrollLeft: 200 },
    ])('scrolls a table without a cell that stays for a button at $left (#2069)', ({ left, scrollLeft }) => {
      expect(focusHeader({ keyboard: true, left, stays: false }).scroller.scrollLeft).toBe(scrollLeft)
    })

    it('leaves the table for a button in the cell that stays', () => {
      const { club, scroller } = focusHeader({ keyboard: true, left: 150 })

      vi.spyOn(club, 'matches').mockReturnValue(true)
      act(() => club.focus())
      expect(scroller.scrollLeft).toBe(200)
    })
  })

  describe('before the page is printed', () => {
    // A table that is `width` wide while its block has the room of the paper.
    const print = (width: number, { className = 'hf-data-table' } = {}) => {
      const seen: { measuring: null | string; room: string }[] = []
      const sizes = { width }

      vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (this: HTMLElement) {
        const scroller = this.parentElement!

        seen.push({ measuring: scroller.getAttribute('data-measuring'), room: scroller.style.inlineSize })

        return sizes.width
      })

      const { container, unmount } = render(
        <TableScroll className="hf-table-container" label="De clubs">
          <table className={className} />
        </TableScroll>,
      )
      const scroller = container.querySelector<HTMLElement>('.hf-table-scroll')!
      const again = () => {
        act(() => {
          window.dispatchEvent(new Event('beforeprint'))
        })
      }
      const zoom = () => scroller.style.getPropertyValue('--hf-table-paper-zoom')

      again()

      return { again, scroller, seen, sizes, unmount, zoom }
    }

    it('measures the table once, in the room of the paper and with room for its names', () => {
      const { scroller, seen } = print(500)

      // The room of paper is 564 pixels, and the screen has its text 8 to 7 as large.
      expect(seen).toEqual([{ measuring: 'paper', room: '644px' }])
      expect(scroller.hasAttribute('data-measuring')).toBe(false)
      expect(scroller.style.inlineSize).toBe('')
    })

    it('leaves a table that fits at its size', () => {
      const { scroller, zoom } = print(644)

      expect(zoom()).toBe('')
      expect(scroller.hasAttribute('data-paper')).toBe(false)
    })

    it.each([
      { expected: '', width: 644 },
      { expected: '0.95', width: 672 },
    ])(
      'gives the names of a ranking with columns that stay their room on paper, at $width pixels',
      ({ expected, width }) => {
        const { scroller, zoom } = print(width, { className: 'hf-data-table-sticky hf-data-table-sticky-place' })

        expect(zoom()).toBe(expected)
        // The rules for paper give the names that room.
        expect(scroller.hasAttribute('data-paper')).toBe(true)
      },
    )

    it.each([
      { name: 'closed', open: undefined },
      { name: 'open', open: '' },
    ])('counts the columns behind a button, and leaves it $name', ({ open }) => {
      const shown: boolean[] = []

      vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (this: HTMLElement) {
        shown.push(this.closest('.hf-data-table-more')!.hasAttribute('data-open'))

        return 700
      })

      const { container } = render(
        <div className="hf-data-table-more" data-open={open}>
          <TableScroll className="hf-table-container" label="De clubs">
            <table className="hf-data-table" />
          </TableScroll>
        </div>,
      )

      act(() => {
        window.dispatchEvent(new Event('beforeprint'))
      })

      expect(shown).toEqual([true])
      expect(container.querySelector('.hf-data-table-more')!.getAttribute('data-open')).toBe(open ?? null)
    })

    it('measures a table with groups of columns with all of them, and leaves one group after', () => {
      const shown: boolean[] = []

      // One group fits on the sheet, all the columns are too wide for it.
      vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (this: HTMLElement) {
        const all = this.closest('.hf-data-table-groups')!.hasAttribute('data-all')

        shown.push(all)

        return all ? 765 : 400
      })

      const { container } = render(
        <div className="hf-data-table-groups" data-ready="">
          <TableScroll className="hf-table-container" label="Alle spelers">
            <table className="hf-data-table" />
          </TableScroll>
        </div>,
      )

      act(() => {
        window.dispatchEvent(new Event('beforeprint'))
      })

      const scroller = container.querySelector<HTMLElement>('.hf-table-scroll')!

      expect(shown).toEqual([true])
      expect(scroller.style.getPropertyValue('--hf-table-paper-zoom')).toBe('0.84')
      expect(container.querySelector('.hf-data-table-groups')!.hasAttribute('data-all')).toBe(false)
    })

    it.each([
      { expected: '0.99', width: 645 },
      { expected: '0.87', width: 732 },
      { expected: '0.84', width: 765 },
      { expected: '0.8', width: 900 },
    ])('makes a table of $width pixels $expected of its size', ({ expected, width }) => {
      expect(print(width).zoom()).toBe(expected)
    })

    it('does not give the names that room when it checks on screen, after a print, whether the table fits', () => {
      stubLayout(300, 300)
      const { scroller } = print(727, { className: 'hf-data-table-sticky hf-data-table-sticky-place' })
      const measured: (null | string)[] = []

      vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockImplementation(function (this: HTMLElement) {
        measured.push(this.getAttribute('data-measuring'))

        return 400
      })
      vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(300)
      act(() => observers.forEach((notify) => notify()))

      expect(scroller.hasAttribute('data-paper')).toBe(true)
      expect(measured).toEqual([null, ''])
    })

    it('forgets the size of an earlier print once the table fits', () => {
      const { again, scroller, sizes, zoom } = print(727)

      sizes.width = 644
      again()

      expect(zoom()).toBe('')
      expect(scroller.hasAttribute('data-paper')).toBe(false)
    })

    it('leaves the first column of a table without places as narrow as its words', () => {
      const { scroller } = print(500, { className: 'hf-data-table-sticky' })

      expect(scroller.hasAttribute('data-paper')).toBe(false)
    })

    it('counts with the size of text that print.css sets for paper', () => {
      const read = (file: string) => readFileSync(join(import.meta.dirname, '../..', file), 'utf8')
      const css = read('print.css')

      expect(read('tokens/typography.css')).toContain(`--hf-paper-font-size: ${paperTextShare * 100}%;`)
      expect(css).toContain('font-size: var(--hf-paper-font-size);')
      expect(css).toContain(`--hf-content-max-width: calc(38rem / ${paperTextShare});`)
    })

    it('stops listening once the table is gone', () => {
      const { again, seen, unmount } = print(500)

      unmount()
      again()

      expect(seen).toHaveLength(1)
    })
  })

  it('is the block of every table, but not of the tables of a group with a row length', () => {
    const table = (
      <DataTable caption="Winst" columns={['Winst', 'Keer']} rows={[{ cells: [1], header: '1–0' }]} sortable={false} />
    )

    expect(renderToStaticMarkup(table)).toContain('hf-table-scroll')
    expect(renderToStaticMarkup(<DataTable.Group>{table}</DataTable.Group>)).toContain('hf-table-scroll')
    expect(renderToStaticMarkup(<DataTable.Group rowLength={7}>{table}</DataTable.Group>)).not.toContain(
      'hf-table-scroll',
    )
  })
})
