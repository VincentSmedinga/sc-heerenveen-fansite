import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { measureOptions } from './measure-options'
import { SegmentedControl } from './SegmentedControl'

const options = [
  { label: 'Licht', value: 'light' },
  { label: 'Donker', value: 'dark' },
] as const

measureOptions()

describe('SegmentedControl', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('is a group with a name, with a button for each option', () => {
    render(<SegmentedControl label="Thema" onChange={vi.fn()} options={options} value="light" />)

    const group = screen.getByRole('group', { name: 'Thema' })

    expect(group.className).toBe('hf-segmented-control')
    expect(screen.getAllByRole('button').map((button) => button.textContent)).toEqual(['Licht', 'Donker'])
  })

  it('has no icons unless an option asks for one', () => {
    render(<SegmentedControl label="Thema" onChange={vi.fn()} options={options} value="light" />)

    expect(document.querySelector('svg')).toBeNull()
  })

  it('puts the icon of an option in front of its text, filled on the pressed button and a line on the others', () => {
    render(
      <SegmentedControl
        label="Thema"
        onChange={vi.fn()}
        options={[
          { icon: 'sun', label: 'Licht', value: 'light' },
          { icon: 'moon', label: 'Donker', value: 'dark' },
        ]}
        value="dark"
      />,
    )
    const light = screen.getByRole('button', { name: 'Licht' })
    const dark = screen.getByRole('button', { name: 'Donker' })

    expect(light.querySelector('svg')?.getAttribute('fill')).toBe('none')
    expect(dark.querySelector('svg')?.getAttribute('fill')).toBe('currentColor')
    expect(light.querySelector('.hf-segmented-label')?.firstElementChild?.firstElementChild?.className).toBe(
      'hf-icon-head',
    )
    expect(light.textContent).toBe('Licht')
    expect(dark.textContent).toBe('Donker')
  })

  it('keeps the pressed state in aria-pressed whatever the icon shows', () => {
    render(
      <SegmentedControl
        label="Thema"
        onChange={vi.fn()}
        options={[
          { icon: 'sun', label: 'Licht', value: 'light' },
          { icon: 'moon', label: 'Donker', value: 'dark' },
        ]}
        value="light"
      />,
    )

    expect(screen.getByRole('button', { name: 'Licht' }).getAttribute('aria-pressed')).toBe('true')
    expect(screen.getByRole('button', { name: 'Donker' }).getAttribute('aria-pressed')).toBe('false')
  })

  it('presses only the button of the value, and none of them sends a form', () => {
    render(<SegmentedControl label="Thema" onChange={vi.fn()} options={options} value="dark" />)

    expect(screen.getByRole('button', { name: 'Licht' }).getAttribute('aria-pressed')).toBe('false')
    expect(screen.getByRole('button', { name: 'Donker' }).getAttribute('aria-pressed')).toBe('true')
    for (const button of screen.getAllByRole('button')) {
      expect(button.getAttribute('type')).toBe('button')
    }
  })

  it('calls onChange with the value of the button that is pressed, also the one that is already pressed', () => {
    const onChange = vi.fn()

    render(<SegmentedControl label="Thema" onChange={onChange} options={options} value="light" />)
    fireEvent.click(screen.getByRole('button', { name: 'Donker' }))
    fireEvent.click(screen.getByRole('button', { name: 'Licht' }))

    expect(onChange.mock.calls).toEqual([['dark'], ['light']])
  })

  it('holds no state: the pressed button stays the one of the value until the page changes it', () => {
    render(<SegmentedControl label="Thema" onChange={vi.fn()} options={options} value="light" />)
    fireEvent.click(screen.getByRole('button', { name: 'Donker' }))

    expect(screen.getByRole('button', { name: 'Licht' }).getAttribute('aria-pressed')).toBe('true')
  })

  it('places the thumb under the pressed button, from where that button measures', () => {
    const { rerender } = render(
      <SegmentedControl
        label="Thema"
        onChange={vi.fn()}
        options={[...options, { label: 'Systeem', value: 'system' }]}
        value="dark"
      />,
    )
    const group = screen.getByRole('group', { name: 'Thema' })

    expect(group.style.getPropertyValue('--hf-segmented-x')).toBe('80px')
    expect(group.style.getPropertyValue('--hf-segmented-y')).toBe('0px')
    expect(group.style.getPropertyValue('--hf-segmented-width')).toBe('80px')
    expect(group.style.getPropertyValue('--hf-segmented-height')).toBe('44px')
    expect(group.hasAttribute('data-placed')).toBe(true)

    rerender(
      <SegmentedControl
        label="Thema"
        onChange={vi.fn()}
        options={[...options, { label: 'Systeem', value: 'system' }]}
        value="system"
      />,
    )

    expect(group.style.getPropertyValue('--hf-segmented-x')).toBe('160px')
    expect(group.style.getPropertyValue('--hf-segmented-width')).toBe('80px')
  })

  it('places the thumb again when the group or its place changes size', () => {
    const watched: Element[] = []
    const callbacks: (() => void)[] = []

    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback: () => void) {
          callbacks.push(callback)
        }

        disconnect() {}

        observe(target: Element) {
          watched.push(target)
        }
      },
    )
    render(
      <div data-testid="place">
        <SegmentedControl label="Thema" onChange={vi.fn()} options={options} value="dark" />
      </div>,
    )

    expect(watched).toEqual([screen.getByRole('group', { name: 'Thema' }), screen.getByTestId('place')])
    expect(callbacks).toHaveLength(1)
  })

  it('lets the thumb jump when the width of the place changes, and slide otherwise', () => {
    let place = () => {}
    let width = 600

    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback: () => void) {
          place = callback
        }

        disconnect() {}

        observe() {}
      },
    )
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(() => width)
    render(<SegmentedControl label="Thema" onChange={vi.fn()} options={options} value="dark" />)
    const group = screen.getByRole('group', { name: 'Thema' })

    place()
    expect(group.hasAttribute('data-jump')).toBe(false)

    width = 320
    place()
    expect(group.hasAttribute('data-jump')).toBe(true)

    place()
    expect(group.hasAttribute('data-jump')).toBe(false)
  })

  it('leaves the thumb out when the value is none of the options', () => {
    render(<SegmentedControl label="Thema" onChange={vi.fn()} options={options} value={'other' as 'light'} />)

    expect(screen.getByRole('group', { name: 'Thema' }).hasAttribute('data-placed')).toBe(false)
  })

  it('has the standard size without a class, and the small size with the shared class', () => {
    const { rerender } = render(<SegmentedControl label="Thema" onChange={vi.fn()} options={options} value="light" />)

    expect(screen.getByRole('group').className).toBe('hf-segmented-control')

    rerender(<SegmentedControl label="Thema" onChange={vi.fn()} options={options} size="small" value="light" />)

    expect(screen.getByRole('group').className).toBe('hf-segmented-control hf-size-small')
    expect(screen.getByRole('group').hasAttribute('size')).toBe(false)
  })

  it('keeps the class and the style of the caller next to its own', () => {
    render(
      <SegmentedControl
        className="extra"
        label="Thema"
        onChange={vi.fn()}
        options={options}
        style={{ marginBlockStart: '1px' }}
        value="light"
      />,
    )
    const group = screen.getByRole('group')

    expect(group.className).toBe('hf-segmented-control extra')
    expect(group.style.marginBlockStart).toBe('1px')
  })

  it('wraps the text of an option with a copy of it for the bold width, and the name stays the text', () => {
    render(<SegmentedControl label="Thema" onChange={vi.fn()} options={options} value="light" />)
    const button = screen.getByRole('button', { name: 'Licht' })

    expect(button.querySelector('.hf-segmented-label')?.getAttribute('data-label')).toBe('Licht')
  })

  afterEach(() => {
    Reflect.deleteProperty(HTMLElement.prototype, 'scrollTo')
    Reflect.deleteProperty(HTMLElement.prototype, 'scrollWidth')
    Reflect.deleteProperty(HTMLElement.prototype, 'clientWidth')
  })

  it('scrolls the pressed button to the middle of a row that is wider than the group', () => {
    const scrollTo = vi.fn()

    Object.defineProperty(HTMLElement.prototype, 'scrollTo', { configurable: true, value: scrollTo })
    Object.defineProperty(HTMLElement.prototype, 'scrollWidth', { configurable: true, get: () => 240 })
    Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, get: () => 100 })

    render(
      <SegmentedControl
        label="Thema"
        onChange={vi.fn()}
        options={[...options, { label: 'Systeem', value: 'system' }]}
        value="system"
      />,
    )

    // The third button is at 160px, 80px wide: its middle, 200px, goes to the middle of 100px.
    expect(scrollTo).toHaveBeenCalledWith({ behavior: 'instant', left: 150 })
  })
})
