import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { render } from '../../test-dots'
import { StoryQuote } from './StoryQuote'

describe('StoryQuote', () => {
  it('is a blockquote with the text and its source', () => {
    render(<StoryQuote source="Testfan · 1 november 2026">Wat een middag.</StoryQuote>)

    const quote = screen.getByRole('blockquote')

    expect(quote.textContent).toBe('Wat een middag.Testfan · 1 november 2026')
  })

  it('has no footer without a source', () => {
    const { container } = render(<StoryQuote>Wat een middag.</StoryQuote>)

    expect(container.querySelector('footer')).toBeNull()
  })

  it('leaves an address in the story as text', () => {
    render(<StoryQuote source="Testfan">Kijk op https://voorbeeld.test.</StoryQuote>)

    expect(screen.queryByRole('link')).toBeNull()
  })
})
