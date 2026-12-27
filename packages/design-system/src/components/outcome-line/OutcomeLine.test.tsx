import { describe, expect, it } from 'vitest'

import { render } from '../../test-dots'
import { OutcomeLine } from './OutcomeLine'

describe('OutcomeLine', () => {
  it('has the text, and a bar that a screen reader skips', () => {
    const { container } = render(
      <OutcomeLine draws={15} losses={52} wins={9}>
        9 gewonnen · 15 gelijk · 52 verloren
      </OutcomeLine>,
    )

    expect(container.querySelector('.hf-outcome-line > span:last-child')?.textContent).toBe(
      '9 gewonnen · 15 gelijk · 52 verloren',
    )
    expect(container.querySelector('.hf-split-bar')?.getAttribute('aria-hidden')).toBe('true')
  })
})
