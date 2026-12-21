import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { withoutIcons } from '#src/without-icons'

import { BackLink } from './BackLink'

describe('the link back of a page of Fans', () => {
  const html = renderToStaticMarkup(<BackLink href="/fans/fjouwer">Fjouwer</BackLink>)

  it('stands in the area back, as a link with only the name of the page', () => {
    expect(html).toMatch(/^<div class="hf-page-back"[^>]*><p><a href="\/fans\/fjouwer"/)
    expect(withoutIcons(html)).toContain('<a href="/fans/fjouwer">Fjouwer</a>')
  })

  it('has no words like "Terug naar" and is no button', () => {
    expect(html).not.toContain('Terug')
    expect(html).not.toContain('<button')
  })

  it('draws the arrow as decoration that a screen reader skips', () => {
    expect(html).toContain('aria-hidden="true"')
  })
})
