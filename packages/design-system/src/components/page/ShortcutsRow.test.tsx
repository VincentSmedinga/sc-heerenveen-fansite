import { act, fireEvent, render, screen } from '@testing-library/react'
import { hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import * as follow from './followPage'
import { restoreRowScript } from './rowMemory'
import { ShortcutsRow } from './ShortcutsRow'

// jsdom has no layout, so the test gives the row and the link the boxes and sizes they have.
const box = (left: number, right: number) => ({ left, right }) as DOMRect

const renderRow = ({
  keyboard = true,
  link,
  scrolls = true,
}: {
  keyboard?: boolean
  link: DOMRect
  scrolls?: boolean
}) => {
  const { container } = render(
    <ShortcutsRow>
      <a href="#stand">Stand</a>
    </ShortcutsRow>,
  )
  const row = container.firstElementChild as HTMLElement
  const anchor = screen.getByRole('link')
  const scrollIntoView = vi.fn()

  Object.defineProperty(row, 'scrollWidth', { value: scrolls ? 600 : 260 })
  Object.defineProperty(row, 'clientWidth', { value: 260 })
  vi.spyOn(row, 'getBoundingClientRect').mockReturnValue(box(100, 360))
  vi.spyOn(anchor, 'getBoundingClientRect').mockReturnValue(link)
  vi.spyOn(window, 'getComputedStyle').mockReturnValue({ scrollPaddingLeft: '29px' } as CSSStyleDeclaration)
  vi.spyOn(anchor, 'matches').mockImplementation((selector) => keyboard && selector === ':focus-visible')
  anchor.scrollIntoView = scrollIntoView

  return { anchor, row, scrollIntoView }
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('ShortcutsRow', () => {
  it('makes the bar follow the page while it is on the page, and stops when it goes', () => {
    const stop = vi.fn()
    const followPage = vi.spyOn(follow, 'followPage').mockReturnValue(stop)
    const { container, unmount } = render(
      <ShortcutsRow>
        <a href="#stand">Stand</a>
      </ShortcutsRow>,
    )

    expect(followPage).toHaveBeenCalledWith(container.firstElementChild)
    expect(stop).not.toHaveBeenCalled()

    unmount()

    expect(stop).toHaveBeenCalledTimes(1)
  })

  it('has no current link in its markup, as the server sends it, until the page is scrolled', () => {
    const { container } = render(
      <ShortcutsRow>
        <a href="#stand">Stand</a>
      </ShortcutsRow>,
    )

    expect(container.querySelector('[aria-current]')).toBeNull()
  })

  it('is the row of the bar, around its list', () => {
    const { row } = renderRow({ link: box(150, 250) })

    expect(row.className).toBe('hf-page-shortcuts-row')
    expect(row.querySelector('a')).not.toBeNull()
  })

  it('leaves the row alone when the link that gets the focus is clear of the fade', () => {
    const { anchor, scrollIntoView } = renderRow({ link: box(150, 250) })

    fireEvent.focus(anchor)

    expect(scrollIntoView).not.toHaveBeenCalled()
  })

  it('scrolls the start of the link to the start of the row when it is under the fade at the end', () => {
    const { anchor, scrollIntoView } = renderRow({ link: box(300, 361) })

    fireEvent.focus(anchor)

    expect(scrollIntoView).toHaveBeenCalledWith({ block: 'nearest', inline: 'start' })
  })

  it('does the same when the link is under the fade at the start, or half out of the row', () => {
    const { anchor, scrollIntoView } = renderRow({ link: box(110, 190) })

    fireEvent.focus(anchor)

    expect(scrollIntoView).toHaveBeenCalledTimes(1)
  })

  it('does nothing when the link is pressed with a finger or a mouse, which would move it from under the finger', () => {
    const { anchor, scrollIntoView } = renderRow({ keyboard: false, link: box(300, 361) })

    fireEvent.focus(anchor)

    expect(scrollIntoView).not.toHaveBeenCalled()
  })

  it('does nothing in a row that does not scroll, as at the narrowest width, where it wraps', () => {
    const { anchor, scrollIntoView } = renderRow({ link: box(300, 361), scrolls: false })

    fireEvent.focus(anchor)

    expect(scrollIntoView).not.toHaveBeenCalled()
  })
})

describe('ShortcutsRow of a bar', () => {
  // The bar is 260px wide and its links 100px each, from 29px (the room of the fade) on. The
  // row starts 100px into the window.
  const left = 100
  const linkWidth = 100

  const layout = ({ width = 600 }: { width?: number } = {}) => {
    vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(width)
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(260)
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      const href = this.getAttribute('href')

      if (href === null) {
        return box(left, left + 260)
      }

      const row = this.closest<HTMLElement>('.hf-page-shortcuts-row')!
      const start = left + 29 + Number(href.slice(1)) * linkWidth - row.scrollLeft

      return box(start, start + linkWidth)
    })
    vi.spyOn(window, 'getComputedStyle').mockReturnValue({ scrollPaddingLeft: '29px' } as CSSStyleDeclaration)
  }

  // jsdom has no scrollTo on elements.
  const scrollTo = vi.fn(function (this: HTMLElement, { left }: ScrollToOptions) {
    this.scrollLeft = left!
  })

  beforeEach(() => {
    sessionStorage.clear()
    scrollTo.mockClear()
    HTMLElement.prototype.scrollTo = scrollTo as unknown as HTMLElement['scrollTo']
  })

  const bar = (current: null | number, memory = 'Wedstrijden') => (
    <ShortcutsRow current={current === null ? null : `#${current}`} follow={false} memory={memory}>
      {[0, 1, 2, 3, 4].map((index) => (
        <a aria-current={index === current ? 'page' : undefined} href={`#${index}`} key={index}>
          {index}
        </a>
      ))}
    </ShortcutsRow>
  )

  const rowOf = (container: HTMLElement) => container.firstElementChild as HTMLElement

  it('starts at the start when nothing is kept and the current link is shown', () => {
    layout()
    const { container } = render(bar(0))

    expect(rowOf(container).scrollLeft).toBe(0)
    expect(scrollTo).not.toHaveBeenCalled()
  })

  it('is put back where it was left, and stays when the current link is shown whole', () => {
    layout()
    sessionStorage.setItem('hf-row:Wedstrijden', '150')
    const { container } = render(bar(2))

    expect(rowOf(container).scrollLeft).toBe(150)
    expect(scrollTo).not.toHaveBeenCalled()
  })

  it('keeps how far it is scrolled, a position for each bar', () => {
    layout()
    const { container } = render(bar(null))
    const row = rowOf(container)

    row.scrollLeft = 120
    fireEvent.scroll(row)

    expect(sessionStorage.getItem('hf-row:Wedstrijden')).toBe('120')
    expect(sessionStorage.getItem('hf-row:Spelers')).toBeNull()
  })

  it('scrolls smoothly just far enough to show the current link whole, to a place where the row snaps', () => {
    layout()
    const { container } = render(bar(2))

    // Link 2 runs to 329px and needs 98px of scrolling; the next snap position is 100px.
    expect(rowOf(container).scrollLeft).toBe(100)
    expect(scrollTo).toHaveBeenCalledWith({ behavior: 'smooth', left: 100 })
  })

  it('goes back to the start of the current link when the row is past it', () => {
    layout()
    sessionStorage.setItem('hf-row:Wedstrijden', '300')
    const { container } = render(bar(1))

    expect(rowOf(container).scrollLeft).toBe(100)
  })

  it('does not scroll further than the end of the row', () => {
    layout({ width: 500 })
    const { container } = render(bar(4))

    // It would take 300px, and the row has 240px to scroll.
    expect(rowOf(container).scrollLeft).toBe(240)
  })

  it('goes there at once for a visitor who asks for less motion', () => {
    layout()
    window.matchMedia = vi.fn(() => ({ matches: true })) as unknown as typeof window.matchMedia
    render(bar(2))

    expect(scrollTo).toHaveBeenCalledWith({ behavior: 'instant', left: 100 })
    delete (window as Partial<Window>).matchMedia
  })

  it('leaves a row that does not scroll alone, as at the narrowest width, where it wraps', () => {
    layout({ width: 260 })
    render(bar(2))

    expect(scrollTo).not.toHaveBeenCalled()
  })

  it('shows the current link again when the address changes, as on a click inside the site', () => {
    layout()
    const { container, rerender } = render(bar(null))

    rerender(bar(3))

    expect(rowOf(container).scrollLeft).toBe(200)
  })

  it('leaves a row the visitor has moved while the address stays the same', () => {
    layout()
    const { container, rerender } = render(bar(0))
    rowOf(container).scrollLeft = 5

    rerender(bar(0))

    expect(rowOf(container).scrollLeft).toBe(5)
  })

  it('is put back again when the browser brings the page back as it was', () => {
    layout()
    const { container } = render(bar(null))
    sessionStorage.setItem('hf-row:Wedstrijden', '80')

    window.dispatchEvent(Object.assign(new Event('pageshow'), { persisted: true }))

    expect(rowOf(container).scrollLeft).toBe(80)
  })

  it('starts at the start, and shows the current link, when the browser blocks storage', () => {
    layout()
    vi.spyOn(window, 'sessionStorage', 'get').mockImplementation(() => {
      throw new Error('blocked')
    })
    const { container } = render(bar(2))
    const row = rowOf(container)

    fireEvent.scroll(row)

    expect(row.scrollLeft).toBe(100)
  })

  it('has a script in the HTML of the server that puts the row back and keeps its position', () => {
    sessionStorage.setItem('hf-row:Wedstrijden', '70')
    const container = document.createElement('div')

    container.innerHTML = renderToString(bar(null))
    const row = rowOf(container)
    const script = row.querySelector(':scope > script')!

    expect(row.dataset['memory']).toBe('hf-row:Wedstrijden')
    expect(script.textContent).toBe(restoreRowScript)

    // A script set with innerHTML does not run, so the test runs it where the browser would.
    vi.spyOn(document, 'currentScript', 'get').mockReturnValue(script as HTMLScriptElement)
    new Function(restoreRowScript)()

    expect(row.scrollLeft).toBe(70)

    row.scrollLeft = 90
    row.dispatchEvent(new Event('scroll'))

    expect(sessionStorage.getItem('hf-row:Wedstrijden')).toBe('90')
  })

  it('hydrates without a mismatch or a warning, and then has no script', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const container = document.createElement('div')

    container.innerHTML = renderToString(bar(null))
    act(() => {
      hydrateRoot(container, bar(null))
    })

    expect(error).not.toHaveBeenCalled()
    expect(container.querySelector('script')).toBeNull()
  })

  it('renders no script in the browser, where React would warn about it', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const { container } = render(bar(null))

    expect(container.querySelector('script')).toBeNull()
    expect(error).not.toHaveBeenCalled()
  })

  it('keeps nothing without a memory, as the bar "Op deze pagina"', () => {
    const { container } = render(
      <ShortcutsRow>
        <a href="#stand">Stand</a>
      </ShortcutsRow>,
    )

    expect(rowOf(container).hasAttribute('data-memory')).toBe(false)
    expect(renderToString(<ShortcutsRow>x</ShortcutsRow>)).not.toContain('<script')
  })
})
