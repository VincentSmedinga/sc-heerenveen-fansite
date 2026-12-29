import { render } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { Card } from './Card'

const css = readFileSync(join(import.meta.dirname, 'card-row.css'), 'utf8').replaceAll(/\/\*.*?\*\//gsu, '')

describe('Card.Row', () => {
  it('is a div with the class around its parts', () => {
    const { container } = render(
      <Card.Row>
        <p>een</p>
      </Card.Row>,
    )

    expect(container.firstElementChild?.tagName).toBe('DIV')
    expect(container.firstElementChild?.className).toBe('hf-card-row')
  })

  it('lets its parts wrap', () => {
    expect(css).toContain('display: flex;')
    expect(css).toContain('flex-wrap: wrap;')
  })
})
