import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { WholeWords } from './WholeWords'

describe('words that never break', () => {
  it('keeps each word whole and lets the line wrap between them', () => {
    expect(renderToStaticMarkup(<WholeWords>Halve finale</WholeWords>)).toBe(
      '<span class="hf-data-table-whole">Halve</span> <span class="hf-data-table-whole">finale</span>',
    )
  })
})
