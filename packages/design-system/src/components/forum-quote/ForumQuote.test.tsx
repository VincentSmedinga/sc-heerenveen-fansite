import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { ForumQuote } from './ForumQuote'

const props = {
  href: 'https://forum.test/discussion/1/een-draad/p2',
  screenName: 'Testlid',
}

describe('ForumQuote', () => {
  it('is a blockquote whose cite is the address of the post', () => {
    const { container } = render(<ForumQuote {...props}>Een testcitaat.</ForumQuote>)
    const quote = container.querySelector('blockquote')

    expect(quote?.getAttribute('cite')).toBe(props.href)
    expect(quote?.className).toBe('hf-forum-quote')
  })

  it('puts the text between quotation marks', () => {
    render(<ForumQuote {...props}>Een testcitaat.</ForumQuote>)

    expect(screen.getByText('‘Een testcitaat.’')).toBeTruthy()
  })

  it('keeps a piece that was left out as […], and does not change the text', () => {
    render(<ForumQuote {...props}>{'Goed begin […] niet verwacht.'}</ForumQuote>)

    expect(screen.getByText('‘Goed begin […] niet verwacht.’')).toBeTruthy()
  })

  it('marks the text so that a line break the editor entered stays a line break', () => {
    const { container } = render(<ForumQuote {...props}>{'Eerste alinea.\n\nTweede alinea.'}</ForumQuote>)
    const text = container.querySelector('.hf-forum-quote-text')
    expect(text?.textContent).toBe('‘Eerste alinea.\n\nTweede alinea.’')
  })

  it('shows markup in the text as text', () => {
    const text = '<script>alert(1)</script> <b>vet</b> https://example.test'
    const { container } = render(<ForumQuote {...props}>{text}</ForumQuote>)

    expect(container.querySelector('script')).toBeNull()
    expect(container.querySelector('b')).toBeNull()
    expect(container.querySelectorAll('a')).toHaveLength(1)
    expect(screen.getByText(`‘${text}’`)).toBeTruthy()
  })

  it('puts the screen name as plain text and the link to the post in the footer', () => {
    const { container } = render(<ForumQuote {...props}>Een testcitaat.</ForumQuote>)
    const footer = container.querySelector('blockquote > footer')
    const link = screen.getByRole('link')

    expect(footer?.textContent).toContain('Testlid')
    expect(footer?.contains(link)).toBe(true)
    expect(link.getAttribute('href')).toBe(props.href)
    expect(link.hasAttribute('target')).toBe(false)
  })

  it('names the link after the member, so links under each other sound different', () => {
    render(<ForumQuote {...props}>Een testcitaat.</ForumQuote>)

    expect(screen.getByRole('link', { name: 'Naar het bericht van Testlid' })).toBeTruthy()
    // The name starts with the words on the screen (WCAG 2.5.3).
    expect(screen.getByRole('link').textContent).toBe('Naar het bericht')
  })

  it('has no image, no profile link and nothing else that loads', () => {
    const { container } = render(<ForumQuote {...props}>Een testcitaat.</ForumQuote>)

    expect(container.querySelector('img, iframe, script, link, source')).toBeNull()
    expect(container.querySelectorAll('a')).toHaveLength(1)
  })

  it('passes an extra class and attribute on', () => {
    const { container } = render(
      <ForumQuote {...props} className="extra" data-test="yes">
        Een testcitaat.
      </ForumQuote>,
    )

    expect(container.querySelector('blockquote')?.className).toBe('hf-forum-quote extra')
    expect(container.querySelector('blockquote')?.getAttribute('data-test')).toBe('yes')
  })
})
