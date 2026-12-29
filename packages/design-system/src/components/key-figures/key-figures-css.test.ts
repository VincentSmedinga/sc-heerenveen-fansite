import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const read = (path: string) =>
  readFileSync(join(import.meta.dirname, path), 'utf8').replaceAll(/\/\*[\s\S]*?\*\//gu, '')

describe('the CSS of the container queries of #1421', () => {
  it('lets four key figures across wait for the width of the list itself', () => {
    const css = read('key-figures.css')

    expect(css).toMatch(/\.hf-key-figures \{\s*container-name: hf-key-figures;\s*container-type: inline-size;/u)
    expect(css).toMatch(/@container hf-key-figures \(inline-size >= 42rem\) \{\s*\.hf-key-figures-across > /u)
    expect(css).not.toMatch(/@media \(width/u)
  })

  it('puts four compact figures in one row from 32rem of the list', () => {
    const css = read('key-figures.css')

    expect(css).toMatch(
      /@container hf-key-figures \(inline-size >= 32rem\) \{\s*\.hf-key-figures-compact\.hf-key-figures-four > \.hf-key-figure \{\s*flex-basis: calc\(\(100% - 3 \* var\(--hf-space-xl\)\) \/ 4\);/u,
    )
  })

  it('keeps compact figures as far apart as other cards (#2901)', () => {
    const css = read('key-figures.css')

    expect(css).toMatch(/\.hf-key-figures \{[^}]*\sgap: var\(--hf-space-xl\);/u)
    expect(css.match(/(?<![-\w])(?:column-|row-)?gap: [^;]*/gu)).toEqual([
      'gap: var(--hf-space-xl)',
      'gap: var(--hf-space-xs)',
    ])
  })

  it('gives a card less padding at the sides in a narrow column (#2667)', () => {
    const css = read('key-figures.css')

    expect(css).toMatch(
      /@container hf-key-figures \(inline-size < 20rem\) \{\s*\.hf-key-figures > \.hf-key-figure \{\s*padding-inline: var\(--hf-space-s\);/u,
    )
  })

  it('puts four key figures one under the other in a column that is too narrow for two', () => {
    const css = read('key-figures.css')

    expect(css).toMatch(
      /@container hf-key-figures \(inline-size < 14rem\) \{\s*\.hf-key-figures-four > \.hf-key-figure \{\s*flex-basis: 100%;/u,
    )
  })

  it('gives a figure that is a word the whole width in a narrow column (#2823)', () => {
    const css = read('key-figures.css')

    expect(css).toMatch(
      /@container hf-key-figures \(inline-size < 28rem\) \{\s*\.hf-key-figures > \.hf-key-figure-word \{\s*flex-basis: 100%;/u,
    )
    expect(css).toMatch(/var\(--hf-key-figure-width\) \* var\(--hf-figure-large-font-size\)/u)
  })

  it('lets the list of players wait for the width of the block around it', () => {
    const css = read('../player-list/player-list.css')

    expect(css).toMatch(
      /\.hf-player-list-container \{\s*container-name: hf-player-list;\s*container-type: inline-size;/u,
    )
    expect(css).toMatch(/@container hf-player-list \(inline-size >= 32rem\) \{\s*\.hf-player-list \{\s*column-gap/u)
    expect(css).not.toMatch(/@media \(width/u)
    expect(read('../card-columns/card-columns.css')).not.toContain('.hf-player-list')
  })

  it('lets the bar of the results wait for the width of its line', () => {
    const css = read('../outcome-line/outcome-line.css')

    expect(css).toMatch(/\.hf-outcome-line \{\s*container-name: hf-outcome-line;\s*container-type: inline-size;/u)
    expect(css).toMatch(
      /@container hf-outcome-line \(inline-size >= 40rem\) \{\s*\.hf-outcome-line > \.hf-outcome-line-bar \{/u,
    )
    expect(css).not.toMatch(/@media \(width/u)
  })
})
