import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { Card } from './Card'

describe('Card.Note', () => {
  it('is a paragraph in Meta with balanced lines', () => {
    const { container } = render(<Card.Note>Alleen de Eredivisie.</Card.Note>)

    expect(container.innerHTML).toBe('<p class="hf-meta hf-text-remark">Alleen de Eredivisie.</p>')
  })

  it('keeps a class and the other attributes it is given', () => {
    const { container } = render(
      <Card.Note className="eigen" id="regel">
        Alleen Europa.
      </Card.Note>,
    )

    expect(container.firstElementChild?.className).toBe('hf-meta hf-text-remark eigen')
    expect(container.firstElementChild?.id).toBe('regel')
  })
})
