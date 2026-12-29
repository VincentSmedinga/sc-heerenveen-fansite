import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { CardColumns } from './CardColumns'

describe('CardColumns', () => {
  it('keeps the cards in the order they are given, inside one grid', () => {
    const html = renderToStaticMarkup(
      <CardColumns>
        <p>A</p>
        <p>B</p>
        <p>C</p>
      </CardColumns>,
    )

    expect(html).toBe(
      '<div class="hf-card-columns hf-cards"><div class="hf-card-columns-grid"><p>A</p><p>B</p><p>C</p></div></div>',
    )
  })

  it('has three columns only when asked, and two by default', () => {
    expect(renderToStaticMarkup(<CardColumns />)).not.toContain('hf-card-columns-three')
    expect(renderToStaticMarkup(<CardColumns columns={2} />)).not.toContain('hf-card-columns-three')
    expect(renderToStaticMarkup(<CardColumns columns={3} />)).toContain(
      'class="hf-card-columns hf-cards hf-card-columns-three"',
    )
  })

  it('is compact only when asked', () => {
    expect(renderToStaticMarkup(<CardColumns />)).not.toContain('hf-card-columns-compact')
    expect(renderToStaticMarkup(<CardColumns compact />)).toContain(
      'class="hf-card-columns hf-cards hf-card-columns-compact"',
    )
  })

  it('has cards of equal height only when asked', () => {
    expect(renderToStaticMarkup(<CardColumns />)).not.toContain('hf-card-columns-equal')
    expect(renderToStaticMarkup(<CardColumns columns={3} equal />)).toContain(
      'class="hf-card-columns hf-cards hf-card-columns-three hf-card-columns-equal"',
    )
  })

  it('puts a lead card before the grid of the others, in the order of reading', () => {
    const html = renderToStaticMarkup(
      <CardColumns columns={3} lead={<p>A</p>}>
        <p>B</p>
        <p>C</p>
      </CardColumns>,
    )

    expect(html).toBe(
      '<div class="hf-card-columns hf-cards hf-card-columns-three"><div class="hf-card-columns-split"><p>A</p><div class="hf-card-columns-grid"><p>B</p><p>C</p></div></div></div>',
    )
  })

  it('passes a class and attributes to the container', () => {
    const html = renderToStaticMarkup(<CardColumns className="extra" id="x" />)

    expect(html).toContain('class="hf-card-columns hf-cards extra"')
    expect(html).toContain('id="x"')
  })
})

// jsdom applies no rules in a cascade layer or a container query, so the test reads the text.
describe('card-columns.css', () => {
  const css = readFileSync(join(import.meta.dirname, 'card-columns.css'), 'utf8').replace(/\/\*.*?\*\//gs, '')

  it('has a grid of two columns, and grid lanes only behind @supports', () => {
    expect(css).toContain('repeat(2, minmax(0, 1fr))')
    expect(css).toMatch(/@supports \(display: grid-lanes\) \{[^}]*display: grid-lanes;/s)
    expect(css.match(/display: grid-lanes;/g)).toHaveLength(1)
  })

  it('has three columns from 52rem, measured on the container, only for the three-column variant', () => {
    expect(css).toMatch(
      /@container hf-card-columns \(width >= 52rem\) \{\s*\.hf-card-columns-three > \.hf-card-columns-grid,\s*\.hf-card-columns-three > \.hf-card-columns-split \{\s*grid-template-columns: repeat\(3, minmax\(0, 1fr\)\);/,
    )
    expect(css).toContain('@container hf-card-columns (width >= 28rem)')
  })

  it('gives the cards beside a lead one column from 28rem and two from 52rem', () => {
    const [middle, wide] = css.split('@container hf-card-columns (width >= 52rem)')

    expect(middle).toMatch(
      /\.hf-card-columns-split > \.hf-card-columns-grid \{\s*grid-template-columns: minmax\(0, 1fr\);/,
    )
    expect(wide).toMatch(
      /\.hf-card-columns-three > \.hf-card-columns-split > \.hf-card-columns-grid \{\s*grid-column: span 2;\s*grid-template-columns: repeat\(2, minmax\(0, 1fr\)\);/,
    )
  })

  it('gives a transparent card that is a part of a card no space at the sides', () => {
    expect(css).toMatch(
      /\.hf-card \.hf-card-columns-grid > \.hf-card-transparent \{\s*border-width: 0;\s*padding-inline: 0;\s*\}/,
    )
  })

  it('puts the compact parts side by side from 16rem, with the medium space between them', () => {
    expect(css).toMatch(/\.hf-card-columns-compact > \.hf-card-columns-grid \{\s*column-gap: var\(--hf-space-m\);/)
    expect(css).toMatch(
      /@container hf-card-columns \(width >= 16rem\) \{\s*\.hf-card-columns-compact > \.hf-card-columns-grid \{\s*grid-template-columns: repeat\(2, minmax\(0, 1fr\)\);/,
    )
  })

  it('stretches the cards of a row for equal, and keeps them in rows where grid lanes would take over', () => {
    expect(css).toMatch(/\.hf-card-columns-equal > \.hf-card-columns-grid \{\s*align-items: stretch;/)
    expect(css).toMatch(
      /@supports \(display: grid-lanes\) \{[^@]*\.hf-card-columns-equal > \.hf-card-columns-grid \{\s*display: grid;/,
    )
  })

  it('never makes the grid with the lead into grid lanes, so the lead keeps its column', () => {
    expect(css).toMatch(/@supports \(display: grid-lanes\) \{\s*\.hf-card-columns-grid \{\s*display: grid-lanes;/)
  })
})

describe('card-columns.css on paper', () => {
  const css = readFileSync(join(import.meta.dirname, 'card-columns.css'), 'utf8').replace(/\/\*.*?\*\//gs, '')
  const paper = css.slice(css.indexOf('@layer hf.print'))

  it('puts the cards under each other as blocks, and leaves the parts of a compact card side by side', () => {
    expect(paper).toMatch(
      /\.hf-card-columns-split,\s*\.hf-card-columns-split > \.hf-card-columns-grid,\s*\.hf-card-columns:not\(\.hf-card-columns-compact\) > \.hf-card-columns-grid \{\s*display: block;/u,
    )
    expect(paper).toMatch(/> :not\(:last-child\) \{\s*margin-block: 0 var\(--hf-space-xl\);/u)
  })
})

describe('CardColumns with wide', () => {
  const css = readFileSync(join(import.meta.dirname, 'card-columns.css'), 'utf8')

  it('marks the grid only when asked', () => {
    expect(renderToStaticMarkup(<CardColumns />)).not.toContain('hf-card-columns-wide')
    expect(renderToStaticMarkup(<CardColumns wide />)).toContain(
      'class="hf-card-columns hf-cards hf-card-columns-wide"',
    )
  })

  it('keeps wide cards under each other where the place is narrow', () => {
    expect(css).toMatch(
      /@container hf-card-columns \(width < 60rem\) \{\s*\.hf-card-columns-wide > \.hf-card-columns-grid \{\s*grid-template-columns: minmax\(0, 1fr\);/u,
    )
  })
})

describe('CardColumns with row', () => {
  const css = readFileSync(join(import.meta.dirname, 'card-columns.css'), 'utf8')

  it('marks the grid only when asked', () => {
    expect(renderToStaticMarkup(<CardColumns />)).not.toContain('hf-card-columns-row')
    expect(renderToStaticMarkup(<CardColumns row />)).toContain('class="hf-card-columns hf-cards hf-card-columns-row"')
  })

  it('keeps the space of the grid under each other, and a smaller one only inside a card (#2901)', () => {
    const css = readFileSync(join(import.meta.dirname, 'card-columns.css'), 'utf8').replaceAll(/\/\*[\s\S]*?\*\//gu, '')

    expect(css).toMatch(/\.hf-card-columns-split \{[^}]*gap: var\(--hf-space-xl\);/u)
    expect(css.match(/[^\n]*\{\s*row-gap: [^;]*/gu)).toEqual([
      '  .hf-card .hf-card-columns-row > .hf-card-columns-grid {\n    row-gap: var(--hf-space-m)',
    ])
  })

  it('is one column, and from 40rem one row of cards as tall as each other', () => {
    expect(css).toMatch(
      /\n {2}\.hf-card-columns-row > \.hf-card-columns-grid \{\s*display: grid;\s*grid-template-columns: minmax\(0, 1fr\);\s*\}/u,
    )
    expect(css).toMatch(
      /@container hf-card-columns \(width >= 40rem\) \{\s*\.hf-card-columns-row > \.hf-card-columns-grid \{\s*align-items: stretch;\s*grid-auto-columns: minmax\(0, 1fr\);\s*grid-auto-flow: column;/u,
    )
  })
})
