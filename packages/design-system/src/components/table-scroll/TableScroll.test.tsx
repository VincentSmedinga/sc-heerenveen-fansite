import { act, render, screen } from '@testing-library/react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { DataTable } from '../data-table/DataTable'
import { TableScroll } from './TableScroll'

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

  it('is the block of every table of its own, and not of the tables of a group', () => {
    const table = (
      <DataTable caption="Winst" columns={['Winst', 'Keer']} rows={[{ cells: [1], header: '1–0' }]} sortable={false} />
    )

    expect(renderToStaticMarkup(table)).toContain('hf-table-scroll')
    expect(renderToStaticMarkup(<DataTable.Group>{table}</DataTable.Group>)).not.toContain('hf-table-scroll')
  })
})
