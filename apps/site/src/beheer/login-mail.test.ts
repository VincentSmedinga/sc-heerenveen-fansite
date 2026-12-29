import { describe, expect, it } from 'vitest'

import { loginMail } from './login-mail'

describe('the mail to log in to the admin', () => {
  it('gives editors a link and no button, the code and what to do when they did not ask', () => {
    const { html, text } = loginMail('https://example.org/beheer/inloggen?token=t', '012345', 'acceptance')

    expect(html).toContain('Gebruik de link of vul de code in.')
    expect(html).not.toContain('m-button-text" href')
    expect(text).toContain('Inloggen bij het beheer:\nhttps://example.org/beheer/inloggen?token=t')
    expect(text).toContain('\n012345\n')
    expect(text).toContain('Zonder de link of de code komt niemand in je account.')
    expect(`${html}${text}`).not.toContain('Omgeving')
  })
})
