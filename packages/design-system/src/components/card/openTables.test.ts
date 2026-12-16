import { afterEach, describe, expect, it } from 'vitest'

import { keepOpenTables, openCopyClass, widenStage, wideTableClass } from './openTables'

const cardOf = (html: string) => {
  const card = document.createElement('div')

  card.innerHTML = html
  document.body.append(card)

  return card
}

const copyOf = (card: Element) => {
  const copy = card.cloneNode(true) as HTMLElement

  keepOpenTables(card, copy)

  return copy
}

afterEach(() => {
  document.body.replaceChildren()
})

describe('keepOpenTables', () => {
  it('marks the copy of a card with a table in an opened uitklapper', () => {
    const copy = copyOf(cardOf('<details open><table></table></details>'))

    expect(copy.classList.contains(openCopyClass)).toBe(true)
  })

  it('marks the copy of a card with "Toon meer" pressed', () => {
    const copy = copyOf(cardOf('<div class="hf-data-table-more" data-open=""><table></table></div>'))

    expect(copy.classList.contains(openCopyClass)).toBe(true)
  })

  it.each([
    ['a table that was not opened', '<table></table>'],
    ['a table in a closed uitklapper', '<details><table></table></details>'],
    [
      '"Toon meer" pressed in an uitklapper that is closed again',
      '<details><div class="hf-data-table-more" data-open=""><table></table></div></details>',
    ],
    ['an opened uitklapper without a table', '<details open><p>Tekst</p></details><table></table>'],
  ])('leaves the copy of a card with %s alone', (_, html) => {
    const card = cardOf(html)

    expect(copyOf(card).outerHTML).toBe(card.outerHTML)
  })

  it('leaves a card that stands in an opened uitklapper alone', () => {
    const outer = cardOf('<details open><div><table></table></div></details>')
    const card = outer.querySelector('div')!

    expect(copyOf(card).classList.contains(openCopyClass)).toBe(false)
  })

  it('keeps the columns that an opened uitklapper shows without "Toon meer"', () => {
    const copy = copyOf(
      cardOf(
        '<details open><div class="hf-data-table-more"><table><tr><td class="hf-more-column">Beker</td></tr></table></div></details>',
      ),
    )

    expect(copy.querySelector('.hf-data-table-more')?.hasAttribute('data-open')).toBe(true)
  })

  it('leaves the columns that wait behind "Toon meer" on the screen behind it', () => {
    const copy = copyOf(
      cardOf(
        '<details open><div class="hf-data-table-more"><table><tr><td class="hf-more-column" style="display: none">Beker</td></tr></table></div></details>',
      ),
    )

    expect(copy.querySelector('.hf-data-table-more')?.hasAttribute('data-open')).toBe(false)
  })

  it('does not open a table outside an uitklapper, next to one that was opened', () => {
    const copy = copyOf(
      cardOf('<div class="hf-data-table-more"><table></table></div><details open><table></table></details>'),
    )

    expect(copy.querySelector('.hf-data-table-more')?.hasAttribute('data-open')).toBe(false)
  })
})

/**
 * A stage with a copy of 464 pixels, and a block for each table. `overflow` says how much wider
 * a table is than its block when the copy is as wide as it is given.
 */
const stageOf = (overflow: (copyWidth: number) => number[], opened = true, inside = '') => {
  const tables = overflow(464).length
  const stage = cardOf(
    `<div class="hf-card-share-copy ${opened ? openCopyClass : ''}">${`<div class="hf-table-scroll"><table></table></div>`.repeat(tables)}${inside}</div>`,
  )
  const copy = stage.firstElementChild as HTMLElement
  const width = (element: HTMLElement, start: number) =>
    element.style.inlineSize === '' ? start : parseInt(element.style.inlineSize, 10)

  Object.defineProperty(stage, 'offsetWidth', { get: () => width(stage, 512) })
  Object.defineProperty(copy, 'offsetWidth', { get: () => width(copy, 464) })
  copy.querySelectorAll('.hf-table-scroll').forEach((block, index) => {
    Object.defineProperty(block, 'clientWidth', { get: () => copy.offsetWidth })
    Object.defineProperty(block, 'scrollWidth', {
      get: () => copy.offsetWidth + Math.max(0, overflow(copy.offsetWidth)[index]!),
    })
  })

  return { copy, stage }
}

describe('widenStage', () => {
  it('widens the stage and the copy by what the widest table is short', () => {
    const { copy, stage } = stageOf((width) => [500 - width, 600 - width])

    widenStage(stage)

    expect(copy.style.inlineSize).toBe('600px')
    expect(stage.style.inlineSize).toBe('648px')
  })

  it('measures again after each step, so tables that end up side by side still fit', () => {
    // Each of the two tables gets half of the copy once it is 500 wide, and needs 300.
    const { copy, stage } = stageOf((width) => [width < 500 ? 500 - width : 300 - Math.floor(width / 2)])

    widenStage(stage)

    expect(parseInt(copy.style.inlineSize, 10)).toBeGreaterThanOrEqual(600)
  })

  it('gives the row headers of a table that was too wide some room, and of no other', () => {
    const { copy, stage } = stageOf((width) => [600 - width, 0])

    widenStage(stage)

    expect([...copy.querySelectorAll('table')].map((table) => table.classList.contains(wideTableClass))).toEqual([
      true,
      false,
    ])
  })

  it('stops after a number of steps when a table never fits', () => {
    const { copy, stage } = stageOf(() => [10])

    widenStage(stage)

    expect(copy.style.inlineSize).toBe('664px')
  })

  it.each([true, false])('leaves the stage as it is where every table fits (opened: %s)', (opened) => {
    const { copy, stage } = stageOf(() => [0], opened)

    widenStage(stage)

    expect(stage.style.inlineSize).toBe('')
    expect(copy.style.inlineSize).toBe('')
  })

  it('widens for a table that nobody opened too, so a name in it stays whole', () => {
    const { copy, stage } = stageOf((width) => [600 - width], false)

    widenStage(stage)

    expect(copy.style.inlineSize).toBe('600px')
    expect(stage.style.inlineSize).toBe('648px')
  })

  // jsdom knows no container queries, so a class that the test takes away stands for one.
  const columns = '<p class="hf-more-column">Beker</p><span class="hf-table-legend-stop-closed">.</span>'
  const narrow = '<style>.narrow .hf-more-column, .narrow .hf-table-legend-stop-closed { display: none }</style>'

  it.each([
    ['a table that nobody opened', false, 'none'],
    ['an opened table', true, ''],
  ])('keeps the columns that the image of %s has, or lets them unfold', (_, opened, display) => {
    const { copy, stage } = stageOf((width) => [600 - width], opened, columns + narrow)
    copy.classList.add('narrow')

    widenStage(stage)

    expect(copy.querySelector<HTMLElement>('.hf-more-column')?.style.display).toBe(display)
    expect(copy.querySelector<HTMLElement>('.hf-table-legend-stop-closed')?.style.display).toBe(display)
  })
})
