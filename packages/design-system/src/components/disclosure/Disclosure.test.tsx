import { fireEvent, render, screen } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { Disclosure } from './Disclosure'

describe('Disclosure', () => {
  it('is a details element with the summary as its first child and the content after it', () => {
    const { container } = render(<Disclosure summary="Invoer weghalen">Reden</Disclosure>)
    const details = container.querySelector('details')

    expect(details?.firstElementChild?.tagName).toBe('SUMMARY')
    expect(details?.firstElementChild?.textContent).toBe('Invoer weghalen')
    expect(details?.querySelector('.hf-disclosure-content')?.textContent).toBe('Reden')
  })

  it('is closed unless it is open', () => {
    const { container, rerender } = render(<Disclosure summary="Invoer weghalen">Reden</Disclosure>)

    expect(container.querySelector('details')?.open).toBe(false)

    rerender(
      <Disclosure open summary="Invoer weghalen">
        Reden
      </Disclosure>,
    )

    expect(container.querySelector('details')?.open).toBe(true)
  })

  it('hides the arrow from assistive technology, so the summary is named by its text alone', () => {
    render(<Disclosure summary="Invoer weghalen">Reden</Disclosure>)

    expect(
      screen.getByText('Invoer weghalen').closest('summary')?.querySelector('svg')?.getAttribute('aria-hidden'),
    ).toBe('true')
  })

  it('opens and closes when the summary is pressed, without any script of its own', () => {
    const { container } = render(<Disclosure summary="Invoer weghalen">Reden</Disclosure>)
    const details = container.querySelector('details')

    fireEvent.click(screen.getByText('Invoer weghalen'))
    expect(details?.open).toBe(true)

    fireEvent.click(screen.getByText('Invoer weghalen'))
    expect(details?.open).toBe(false)
  })

  it('has a class of its own next to the class passed in, and keeps the other attributes', () => {
    const { container } = render(
      <Disclosure className="extra" id="weghalen" summary="Invoer weghalen">
        Reden
      </Disclosure>,
    )
    const details = container.querySelector('details')

    expect(details?.className).toBe('hf-disclosure extra')
    expect(details?.id).toBe('weghalen')
  })

  it('has no class for its look unless it is plain', () => {
    const { container, rerender } = render(<Disclosure summary="De 2 wedstrijden">Een lijst</Disclosure>)

    expect(container.querySelector('details')?.className).toBe('hf-disclosure')

    rerender(
      <Disclosure appearance="plain" summary="De 2 wedstrijden">
        Een lijst
      </Disclosure>,
    )

    expect(container.querySelector('details')?.className).toBe('hf-disclosure hf-disclosure-plain')
  })

  it('shows the value after the summary, with a comma for a screen reader', () => {
    const { container } = render(
      <Disclosure summary="Tegenstander" value="Ajax">
        Een lijst
      </Disclosure>,
    )

    expect(container.querySelector('summary')?.textContent).toBe('Tegenstander, Ajax')
    expect(container.querySelector('.hf-disclosure-value')?.textContent).toBe(', Ajax')
    expect(container.querySelector('.hf-disclosure-label')?.textContent).toBe('Tegenstander')
  })

  it('shows no value when there is none', () => {
    const { container } = render(
      <Disclosure summary="Tegenstander" value="">
        Een lijst
      </Disclosure>,
    )

    expect(container.querySelector('.hf-disclosure-value')).toBeNull()
    expect(container.querySelector('.hf-disclosure-label')).toBeNull()
  })
})

describe('the CSS of Disclosure', () => {
  it('lets a word of the summary that is longer than the line break, so the arrow stays inside the border', () => {
    // jsdom doesn't apply rules in a cascade layer, so the test reads the text, without
    // comments.
    const css = readFileSync(join(import.meta.dirname, 'disclosure.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
    const summary = css.slice(css.indexOf('> summary {'))

    expect(summary.slice(0, summary.indexOf('}'))).toContain('overflow-wrap: anywhere;')
  })
})

describe('the CSS of the plain Disclosure', () => {
  // jsdom doesn't apply rules in a cascade layer, so the test reads the text, without comments.
  const css = readFileSync(join(import.meta.dirname, 'disclosure.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
  const plain = css.slice(css.indexOf('.hf-disclosure-plain {'))
  const block = (selector: string) => {
    const start = plain.indexOf(selector)

    return plain.slice(start, plain.indexOf('}', start))
  }

  it('has no border and no room at the sides', () => {
    expect(block('.hf-disclosure-plain {')).toContain('border: 0;')
    expect(block('> summary {')).toContain('padding-inline: 0;')
    expect(block('> .hf-disclosure-content {')).toContain('padding-inline: 0;')
  })

  it('puts the arrow right after the text, not at the end of the line', () => {
    expect(block('> summary {')).toContain('justify-content: flex-start;')
    expect(block('> summary {')).toContain('display: inline-flex;')
  })

  it('keeps the height of the target', () => {
    expect(block('> summary {')).not.toContain('min-block-size')
  })
})
