import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const read = (file: string) => readFileSync(join(import.meta.dirname, file), 'utf8').replaceAll(/\/\*.*?\*\//gsu, '')

/** What stands between the braces of every `@layer hf.print` block in a file. */
function printLayerBlocks(css: string) {
  return [...css.matchAll(/@layer hf\.print \{/gu)].map(({ 0: opening, index }) => {
    const start = index + opening.length
    let end = start

    for (let depth = 1; depth > 0 && end < css.length; end += 1) {
      depth += css[end] === '{' ? 1 : css[end] === '}' ? -1 : 0
    }

    return css.slice(start, end - 1)
  })
}

/** The preludes of the rules that are directly in a block, not those nested deeper. */
function topLevelRules(block: string) {
  const rules: string[] = []
  let depth = 0
  let prelude = ''

  for (const character of block) {
    if (character === '{') {
      if (depth === 0) rules.push(prelude.trim())
      depth += 1
      prelude = ''
    } else if (character === '}') {
      depth -= 1
      prelude = ''
    } else {
      prelude += character
    }
  }

  return rules
}

const files = readdirSync(import.meta.dirname, { encoding: 'utf8', recursive: true }).filter((file) =>
  file.endsWith('.css'),
)

describe('the layer for paper', () => {
  it('is stronger than the components and the flow, and weaker than the utilities for one element', () => {
    expect(read('layers.css')).toMatch(/@layer [^;]*hf\.components, hf\.flow, hf\.print, hf\.utilities;/u)
  })

  it('is part of the package', () => {
    expect(read('index.css')).toContain("@import url('./print.css');")
  })

  it('holds only rules for paper, so nothing in it can change the screen', () => {
    const rules = files.flatMap((file) =>
      printLayerBlocks(read(file)).flatMap((block) => topLevelRules(block).map((rule) => `${file}: ${rule}`)),
    )

    expect(rules.length).toBeGreaterThan(0)
    expect(rules.filter((rule) => !rule.includes(': @media print'))).toEqual([])
  })
})

describe('print.css', () => {
  const css = read('print.css')

  it('makes paper light, also with dark chosen, on a white sheet', () => {
    expect(css).toMatch(
      /:root,\s*\[data-theme\] \{\s*--hf-chart-draw-strength: 100%;\s*background-color: var\(--hf-colour-background-surface\);\s*color-scheme: light;\s*\}/u,
    )
  })

  it('makes text 87.5% of its size on screen, as a share, so a reader with larger text keeps it larger', () => {
    expect(css).toMatch(
      /:root \{\s*--hf-content-max-width: calc\(38rem \/ 0\.875\);\s*font-size: var\(--hf-paper-font-size\);\s*\}/u,
    )
    expect(read('tokens/typography.css')).toContain('--hf-paper-font-size: 87.5%;')
  })

  it('keeps the column of the page as wide as on screen: the 38rem of the layout, with the text undone', () => {
    expect(read('tokens/layout.css')).toContain('--hf-content-max-width: 38rem;')
  })

  it('keeps the backgrounds, without the reader ticking them, behind @supports', () => {
    expect(css).toMatch(/@supports \(print-color-adjust: exact\) \{\s*:root \{\s*print-color-adjust: exact;\s*\}\s*\}/u)
  })
})
