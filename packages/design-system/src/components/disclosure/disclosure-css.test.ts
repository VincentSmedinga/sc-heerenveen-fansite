import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const css = readFileSync(join(import.meta.dirname, 'disclosure.css'), 'utf8').replaceAll(/\/\*.*?\*\//gsu, '')

describe('disclosure.css', () => {
  it('keeps a word beside a value whole, unless it is longer than the room beside the arrow', () => {
    expect(css).toMatch(
      /> summary > \.hf-disclosure-label \{\s*max-inline-size: calc\(100% - 3em - 2 \* var\(--hf-space-s\)\);\s*overflow-wrap: break-word;\s*\}/u,
    )
  })

  it('gives the summary less room at its sides on a phone with larger text, not in the plain look', () => {
    expect(css).toMatch(
      /@media \(width < 20em\) \{\s*\.hf-disclosure:not\(\.hf-disclosure-plain\) > summary \{\s*padding-inline: calc\(var\(--hf-space-xs\) \/ 2\);/u,
    )
  })

  it('gives a list with lines less room at its sides on a phone with larger text, not in the plain look', () => {
    expect(css).toMatch(
      /@media \(width < 20em\) \{[^@]*?\.hf-disclosure:not\(\.hf-disclosure-plain\) > \.hf-disclosure-content:has\(> \.hf-list-lines\) \{\s*padding-inline: calc\(var\(--hf-space-xs\) \/ 2\);/u,
    )
  })
})

describe('disclosure.css on paper', () => {
  const print = css.slice(css.indexOf('@layer hf.print'))

  it('opens every disclosure and takes its arrow away, only where the content can be opened', () => {
    expect(print).toMatch(
      /@media print \{\s*@supports \(content-visibility: visible\) and selector\(::details-content\) \{\s*\.hf-disclosure \{\s*&::details-content \{\s*content-visibility: visible;\s*\}\s*> summary \.hf-icon \{\s*display: none;/u,
    )
  })
})
