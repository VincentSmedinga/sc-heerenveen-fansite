import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { SendFailure } from './SendFailure'

describe('the failure of a form', () => {
  // As the server renders it for a visitor without JavaScript.
  it('has the filled-in mail in the link, with the address and an envelope as its text', () => {
    const html = renderToStaticMarkup(
      <SendFailure failure="send" mail={{ subject: 'Help mee', text: 'A & B #1 "c"\nd' }} />,
    )

    expect(html).toContain(
      'href="mailto:fansite@heerenveen.org?subject=Help%20mee&amp;body=A%20%26%20B%20%231%20%22c%22%0D%0Ad"',
    )
    expect(html).toMatch(
      /<span class="hf-icon-head"><svg aria-hidden="true" class="hf-icon"[^>]*>.*<\/svg>f<\/span>ansite@heerenveen\.org<\/a>/,
    )
  })
})
