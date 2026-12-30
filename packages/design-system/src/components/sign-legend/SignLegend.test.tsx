import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { SignLegend } from './SignLegend'

describe('SignLegend', () => {
  it('shows the items first and then each explanation on a line of its own', () => {
    const { container } = render(
      <SignLegend
        id="uitleg"
        items={[{ abbreviation: 'n.v.', name: 'na verlenging' }]}
        notes={['Een streepje: niet bekend.', false, '', 'Nog een regel.']}
      />,
    )
    const legend = container.firstElementChild

    expect(legend?.className).toBe('hf-meta hf-bar-legend')
    expect(legend?.id).toBe('uitleg')
    expect([...(legend?.children ?? [])].map((child) => [child.className, child.textContent])).toEqual([
      ['hf-table-legend', 'n.v. na verlenging'],
      ['hf-table-footnote', 'Een streepje: niet bekend.'],
      ['hf-table-footnote', 'Nog een regel.'],
    ])
  })

  it('has no items when there are none', () => {
    const { container } = render(<SignLegend notes={['Een streepje: niet bekend.']} />)

    expect(container.querySelector('.hf-table-legend')).toBeNull()
  })

  it('shows nothing without items and explanations', () => {
    const { container } = render(<SignLegend items={[]} notes={[false, undefined]} />)

    expect(container.innerHTML).toBe('')
  })
})
