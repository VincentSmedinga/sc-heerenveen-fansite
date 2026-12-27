import { render } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { DescriptionList } from './DescriptionList'

describe('DescriptionList', () => {
  it('is a dl with a dt and a dd for each pair, in the order given', () => {
    const { container } = render(
      <DescriptionList>
        <DescriptionList.Item term="Competitie">Eredivisie</DescriptionList.Item>
        <DescriptionList.Item term="Stadion">Stadion Proeflaan</DescriptionList.Item>
      </DescriptionList>,
    )
    const list = container.querySelector('dl.hf-description-list')

    expect(list).not.toBeNull()
    expect([...container.querySelectorAll('dt')].map((term) => term.textContent)).toEqual(['Competitie', 'Stadion'])
    expect([...container.querySelectorAll('dd')].map((value) => value.textContent)).toEqual([
      'Eredivisie',
      'Stadion Proeflaan',
    ])
  })

  it('keeps each pair in a div that is a child of the dl, with the term first', () => {
    const { container } = render(
      <DescriptionList>
        <DescriptionList.Item term="Hoogste">plek 2</DescriptionList.Item>
      </DescriptionList>,
    )
    const pair = container.querySelector('dl > div')

    expect(pair?.children).toHaveLength(2)
    expect(pair?.firstElementChild?.tagName).toBe('DT')
    expect(pair?.lastElementChild?.tagName).toBe('DD')
  })

  it('passes other props and a class on, to the list and to a pair', () => {
    const { container } = render(
      <DescriptionList className="extra" id="feiten">
        <DescriptionList.Item id="paar" term="Ronde">
          Speelronde 1
        </DescriptionList.Item>
      </DescriptionList>,
    )

    expect(container.querySelector('#feiten')?.className).toBe('hf-description-list extra')
    expect(container.querySelector('#paar > dt')?.textContent).toBe('Ronde')
  })

  it('has the pairs under each other when it is stacked', () => {
    const { container } = render(
      <DescriptionList stacked>
        <DescriptionList.Item term="Eerste doelpunt">4 februari 2003</DescriptionList.Item>
      </DescriptionList>,
    )

    expect(container.querySelector('dl.hf-description-list-stacked')).not.toBeNull()
  })

  it('puts the term and the description on one row when it is stacked and aligned', () => {
    const { container } = render(
      <DescriptionList aligned stacked>
        <DescriptionList.Item term="Spelers">28</DescriptionList.Item>
      </DescriptionList>,
    )

    expect(container.querySelector('dl.hf-description-list-aligned')).not.toBeNull()
  })

  it('ignores aligned without stacked', () => {
    const { container } = render(
      <DescriptionList aligned>
        <DescriptionList.Item term="Spelers">28</DescriptionList.Item>
      </DescriptionList>,
    )

    expect(container.querySelector('dl.hf-description-list-aligned')).toBeNull()
  })

  it('has narrower columns for short pairs, and ignores short when stacked', () => {
    const { container } = render(
      <>
        <DescriptionList id="naast" short>
          <DescriptionList.Item term="Voor ons">5</DescriptionList.Item>
        </DescriptionList>
        <DescriptionList id="onder" short stacked>
          <DescriptionList.Item term="Voor ons">5</DescriptionList.Item>
        </DescriptionList>
      </>,
    )

    expect(container.querySelector('#naast')?.className).toBe('hf-description-list hf-description-list-short')
    expect(container.querySelector('#onder')?.className).toBe('hf-description-list hf-description-list-stacked')
  })

  it('has wider columns for long values, and ignores long when stacked', () => {
    const { container } = render(
      <>
        <DescriptionList id="naast" long>
          <DescriptionList.Item term="Debuut">22 aug 1998</DescriptionList.Item>
        </DescriptionList>
        <DescriptionList id="onder" long stacked>
          <DescriptionList.Item term="Debuut">22 aug 1998</DescriptionList.Item>
        </DescriptionList>
      </>,
    )

    expect(container.querySelector('#naast')?.className).toBe('hf-description-list hf-description-list-long')
    expect(container.querySelector('#onder')?.className).toBe('hf-description-list hf-description-list-stacked')
  })

  it('marks a description that says there is nothing as empty, and no other', () => {
    const { container } = render(
      <DescriptionList stacked>
        <DescriptionList.Item empty term="Hattricks">
          Nog geen
        </DescriptionList.Item>
        <DescriptionList.Item term="Strafschoppen">1</DescriptionList.Item>
      </DescriptionList>,
    )
    const [empty, full] = container.querySelectorAll('dd')

    expect(empty?.className).toBe('hf-description-list-empty')
    expect(full?.hasAttribute('class')).toBe(false)
    expect(empty?.previousElementSibling?.textContent).toBe('Hattricks')
  })

  it('lets an item with a table of streaks break on paper', () => {
    const css = readFileSync(join(import.meta.dirname, 'description-list.css'), 'utf8')

    expect(css.slice(css.indexOf('@media print'))).toMatch(/> div:has\(\.hf-streak-table\) \{\s*break-inside: auto;/u)
  })
})
