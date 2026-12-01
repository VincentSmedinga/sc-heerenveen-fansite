import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const css = readFileSync(join(import.meta.dirname, 'bar.css'), 'utf8').replaceAll(/\/\*.*?\*\//gsu, '')

/** The declarations of the first rule with this selector. */
function declarationsOf(selector: string) {
  const start = css.indexOf(`${selector} {`)

  return start === -1 ? '' : css.slice(start, css.indexOf('}', start))
}

describe('bar.css', () => {
  it('makes the wrapper the container for the query, and positions it so the hidden words of the headers stay in it', () => {
    expect(declarationsOf('.hf-bar-place')).toMatch(/container-type: inline-size/u)
    expect(declarationsOf('.hf-bar-place')).toMatch(/position: relative/u)
  })

  it('gives the space that is left to the name, so the columns of numbers sit close together', () => {
    expect(declarationsOf('.hf-bar-table thead th:not(.hf-numeric)')).toMatch(/inline-size: 100%/u)
  })

  it('lets a long name wrap, and leaves where it breaks to data-table.css', () => {
    expect(declarationsOf('tbody th')).toMatch(/white-space: normal/u)
    expect(css).not.toMatch(/overflow-wrap/u)
  })

  it('puts the years of a top scorer under the name on a narrow place, and shows the column on a wide one', () => {
    expect(declarationsOf('.hf-top-scorers-folded-years')).toMatch(/display: none/u)

    const narrow = css.slice(css.indexOf('@container hf-bar-place (inline-size < 26rem)'))

    // `display: none` takes the column from a screen reader too, so it hears the years once.
    expect(narrow).toMatch(/\.hf-top-scorers-years \.hf-top-scorers-years-column \{\s*display: none;/u)
    expect(narrow).toMatch(
      /\.hf-top-scorers-years \.hf-top-scorers-folded-years \{\s*display: block;\s*white-space: nowrap;/u,
    )
  })

  it('draws the bar as long as the share the component gives, from the start side', () => {
    expect(declarationsOf('&::before')).toMatch(/inline-size: calc\(var\(--hf-bar-share\) \* 1%\)/u)
  })

  it('colours the bars with a part of the colour of their tone, as a bar in a list does', () => {
    expect(declarationsOf('&::before')).toMatch(
      /background-color: color-mix\(in srgb, var\(--hf-chart-colour\) var\(--hf-chart-strength\), transparent\)/u,
    )
  })

  it('is thin, has the corner of every bar on all four sides and no track', () => {
    expect(declarationsOf('.hf-bar')).toMatch(/block-size: var\(--hf-size-bar-thin\)/u)
    expect(declarationsOf('&::before')).toMatch(/border-radius: var\(--hf-radius-bar\)/u)
    expect(css).not.toMatch(/track/u)
  })

  it('keeps the bars visible in forced colours with a system colour', () => {
    expect(css).toMatch(/@media \(forced-colors: active\) \{\s*\.hf-bar::before \{\s*background-color: CanvasText/u)
  })

  it('hides the bar with a container query on the place of the table, not the screen', () => {
    expect(css).toMatch(/@container hf-bar-place \(inline-size < [\d.]+rem\) \{\s*\.hf-bar \{\s*display: none/u)
    expect(css).not.toMatch(/@media \((?:min|max)-width/u)
  })

  it('has no area that scrolls sideways', () => {
    expect(css).not.toMatch(/overflow-x|scroll/u)
  })
})
