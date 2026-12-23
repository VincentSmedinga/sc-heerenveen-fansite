import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { ShirtNumber } from './ShirtNumber'

const texts = (container: HTMLElement) => ({
  heard: container.querySelector('.hf-visually-hidden')?.textContent,
  seen: container.querySelector('[aria-hidden="true"]')?.textContent,
})

describe('ShirtNumber', () => {
  it('shows nr. and says rugnummer', () => {
    const { container } = render(<ShirtNumber number={35} />)

    expect(texts(container)).toEqual({ heard: 'rugnummer 35', seen: 'nr.\u00a035' })
  })

  it('shows both numbers with an arrow that stays on the line, and says daarna', () => {
    const { container } = render(<ShirtNumber number={1} previous={22} />)

    expect(texts(container)).toEqual({ heard: 'rugnummer 22, daarna 1', seen: 'nr.\u00a022\u00a0→\u00a01' })
  })

  it('shows one number when the previous one is the same', () => {
    const { container } = render(<ShirtNumber number={8} previous={8} />)

    expect(texts(container).seen).toBe('nr.\u00a08')
  })
})
