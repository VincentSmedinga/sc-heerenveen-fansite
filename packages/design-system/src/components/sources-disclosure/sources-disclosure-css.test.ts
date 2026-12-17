import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

// Without the comments, which describe the rules in words.
const css = readFileSync(join(import.meta.dirname, 'sources-disclosure.css'), 'utf8').replace(/\/\*.*?\*\//gs, '')

// jsdom animates nothing, so the test reads the text of the file. What a browser does with it
// is measured in the browser (see the pull request for #565).
const arrow = css.match(/\.hf-icon \{([^{}]*)\}/)?.[1] ?? ''
const supports = css.match(/@supports ([^{]*)\{(.*)\n {4}\}\n/s)
const condition = supports?.[1] ?? ''
const block = supports?.[2] ?? ''
const content = block.match(/&::details-content \{([^{}]*)\}/)?.[1] ?? ''
const open = block.match(/&\[open\]::details-content \{([^{}]*)\}/)?.[1] ?? ''

describe('the fold of the sources disclosure in sources-disclosure.css', () => {
  it('animates only in a browser that can animate to auto and knows ::details-content', () => {
    expect(condition).toContain('interpolate-size: allow-keywords')
    expect(condition).toContain('selector(::details-content)')
    expect(block).toContain('interpolate-size: allow-keywords;')
    expect(content).not.toBe('')
  })

  it('is closed at no height and no opacity, and open at auto height and full opacity', () => {
    expect(content).toMatch(/block-size: 0;/)
    expect(content).toMatch(/opacity: 0;/)
    expect(open).toMatch(/block-size: auto;/)
    expect(open).toMatch(/opacity: 1;/)
  })

  it('leaves room for the focus ring in the clipped box, and keeps the height as it was', () => {
    // The ring is 0.1875rem thick and 0.125rem away (base/focus.css): the padding gives it room
    // and the margin takes that back.
    expect(block).toContain('--hf-sources-disclosure-ring: calc(0.1875rem + 0.125rem);')
    expect(content).toContain('padding-block: var(--hf-sources-disclosure-ring);')
    expect(content).toContain('margin-block: calc(-1 * var(--hf-sources-disclosure-ring));')
    expect(block).toMatch(/display: flow-root;/)
    // The fold overlaps the line by that much, so the line has to paint above it.
    expect(block).toMatch(/> summary \{\s*position: relative;\s*z-index: 1;\s*\}/)
  })

  it('moves the height and the opacity with the duration and curve of the arrow', () => {
    const duration = 'var(--hf-motion-duration-short) var(--hf-motion-ease-change)'

    expect(arrow).toContain(`transition: transform ${duration};`)
    expect(content).toContain(`block-size ${duration}`)
    expect(content).toContain(`opacity ${duration}`)
  })

  it('keeps a closing fold in view for the transition and hides it after it, out of the tab order', () => {
    expect(content).toMatch(
      /content-visibility var\(--hf-motion-duration-short\) var\(--hf-motion-ease-change\) allow-discrete/,
    )
  })

  it('has no delay, so reduced motion (a duration of 0s in the tokens) leaves no transition', () => {
    expect(css).not.toMatch(/delay/)
  })
})

describe('the sources disclosure on paper', () => {
  const print = css.slice(css.indexOf('@layer hf.print'))
  const fold = print.match(/&::details-content \{([^{}]*)\}/)?.[1] ?? ''

  it('is for the full credit, in a browser that knows ::details-content', () => {
    expect(print).toMatch(
      /@media print \{\s*@supports \(content-visibility: visible\) and selector\(::details-content\) \{\s*details\.hf-sources-disclosure \{/,
    )
  })

  it('is open at full height and full opacity, without a transition', () => {
    expect(fold).toContain('block-size: auto;')
    expect(fold).toContain('content-visibility: visible;')
    expect(fold).toContain('opacity: 1;')
    expect(fold).toContain('transition: none;')
  })

  it('has no arrow', () => {
    expect(print).toMatch(/> summary \.hf-icon \{\s*display: none;/)
  })
})
