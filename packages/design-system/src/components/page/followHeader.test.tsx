import { render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { followHeader, shrinkAt } from './followHeader'
import { Page } from './Page'

const stuck = () => document.documentElement.style.getPropertyValue('--hf-page-header-stuck')

// jsdom has no layout, so the test gives the header its height and its computed style.
const headerWith = ({ height = 64, position = 'sticky', top = '-12px', windowHeight = '700px' } = {}) => {
  const header = document.createElement('header')

  header.style.position = position
  header.style.top = top
  header.style.setProperty('--hf-small-viewport-height', windowHeight)
  Object.defineProperty(header, 'offsetHeight', { configurable: true, value: height })
  document.body.append(header)

  return header
}

beforeEach(() => {
  vi.stubGlobal('CSS', { supports: () => false })
  vi.stubGlobal('matchMedia', () => ({ addEventListener: vi.fn(), matches: false, removeEventListener: vi.fn() }))
})

afterEach(() => {
  vi.unstubAllGlobals()
  document.body.replaceChildren()
  document.documentElement.removeAttribute('style')
  window.scrollY = 0
})

describe('how far the shield has shrunk', () => {
  it('follows the first 80px of scrolling', () => {
    expect([0, 40, 80, 500].map((scrolled) => shrinkAt(scrolled, false))).toEqual([0, 0.5, 1, 1])
  })

  it('is all or nothing with less motion', () => {
    expect([0, 15, 16, 40].map((scrolled) => shrinkAt(scrolled, true))).toEqual([0, 0, 1, 1])
  })
})

describe('the script of the header', () => {
  it('says how far down the row reaches: its height less what scrolls off', () => {
    const stop = followHeader(headerWith())

    expect(stuck()).toBe('52px')

    stop()
    expect(stuck()).toBe('')
  })

  it('says nothing where the row does not stay, so the bars stand at the top', () => {
    followHeader(headerWith({ position: 'static' }))

    expect(stuck()).toBe('')
  })

  it('lets go of a row that is higher than a fifth of the window', () => {
    const header = headerWith({ height: 153 })
    const stop = followHeader(header)

    expect(header.hasAttribute('data-hf-row-released')).toBe(true)
    expect(stuck()).toBe('')

    stop()
    expect(header.hasAttribute('data-hf-row-released')).toBe(false)
  })

  it('keeps a row of a fifth of the window or less', () => {
    const header = headerWith({ height: 152 })

    followHeader(header)

    expect(header.hasAttribute('data-hf-row-released')).toBe(false)
    expect(stuck()).toBe('140px')
  })

  it('keeps the row in a browser that can not give the height of the window in pixels', () => {
    const header = headerWith({ height: 153, windowHeight: '100svh' })

    followHeader(header)

    expect(header.hasAttribute('data-hf-row-released')).toBe(false)
  })

  it('follows another height of the window or size of the row', () => {
    const header = headerWith({ height: 153 })

    followHeader(header)
    header.style.setProperty('--hf-small-viewport-height', '900px')
    window.dispatchEvent(new Event('resize'))

    expect(header.hasAttribute('data-hf-row-released')).toBe(false)
    expect(stuck()).toBe('141px')

    Object.defineProperty(header, 'offsetHeight', { value: 300 })
    window.dispatchEvent(new Event('resize'))

    expect(header.hasAttribute('data-hf-row-released')).toBe(true)
    expect(stuck()).toBe('')
  })

  it('takes the attribute back where the row can not stay at all', () => {
    const header = headerWith({ height: 153 })

    followHeader(header)
    header.style.position = 'static'
    header.style.top = 'auto'
    window.dispatchEvent(new Event('resize'))

    expect(header.hasAttribute('data-hf-row-released')).toBe(false)
    expect(stuck()).toBe('')
  })

  it('shrinks the shield as the page scrolls, in a browser without scroll animations', () => {
    const header = headerWith()
    const stop = followHeader(header)

    expect(header.style.getPropertyValue('--hf-page-header-shrink')).toBe('0')

    window.scrollY = 40
    window.dispatchEvent(new Event('scroll'))
    expect(header.style.getPropertyValue('--hf-page-header-shrink')).toBe('0.5')

    stop()
    expect(header.style.getPropertyValue('--hf-page-header-shrink')).toBe('')
  })

  it('leaves the shrinking to CSS where scroll animations are known', () => {
    vi.stubGlobal('CSS', { supports: () => true })
    const header = headerWith()

    followHeader(header)

    expect(header.style.getPropertyValue('--hf-page-header-shrink')).toBe('')
  })

  it('follows the header of Page.Header', () => {
    const { container } = render(
      <Page>
        <Page.Header>logo</Page.Header>
      </Page>,
    )

    expect(container.querySelector('header')?.style.getPropertyValue('--hf-page-header-shrink')).toBe('0')
  })
})
