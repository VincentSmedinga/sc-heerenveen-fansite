import { describe, expect, it } from 'vitest'

import { describeAnswer, errorAnnotation, excerpt, logLine, redact, shorten, warningAnnotation } from './log-line.js'

describe('a line of the log with what the host sent', () => {
  it('stays one line, with the newlines and other control characters written out', () => {
    expect(logLine('one\ntwo\r\u001b[31m\u2028three')).toBe('one\\ntwo\\u000d\\u001b[31m\\u2028three')
  })

  it('holds neither form of a command to GitHub Actions', () => {
    const line = logLine('::error::a ::::b ##[error]c')

    expect(line).not.toContain('::')
    expect(line).not.toContain('##[')
  })

  it('leaves ordinary text as it is', () => {
    expect(logLine('<title>404: Niet gevonden</title> 100%')).toBe('<title>404: Niet gevonden</title> 100%')
  })

  it('keeps a percent sign in an annotation from becoming a code, such as a newline', () => {
    expect(errorAnnotation('Check failed', 'a%0A::b')).toBe('::error title=Check failed::a%250A:\\u003ab')
    expect(warningAnnotation('Checked', 'a%0A\n::b')).toBe('::warning title=Checked::a%250A\\n:\\u003ab')
  })
})

describe('the redaction of what the host sent', () => {
  it('turns the home folder of the account into /home/…', () => {
    expect(redact('Error: ENOENT /home/jan/domains/ds.heerenveen.org/public_html/manifests/docs.json')).toBe(
      'Error: ENOENT /home/…/domains/ds.heerenveen.org/public_html/manifests/docs.json',
    )
  })

  it('removes the account name wherever it stands', () => {
    const redacted = redact('-rw-r--r-- 1 jan jan 120 server.mjs\nuser jan at /home/jan/x', 'jan')

    expect(redacted).not.toContain('jan')
    expect(redacted).toContain('/home/…/x')
  })

  it.each([
    ['a cookie header', 'Set-Cookie: session=secret-value; path=/', 'Set-Cookie: …'],
    ['a request header', 'Cookie: session=secret-value', 'Cookie: …'],
    ['a script', '<script>document.cookie="id=secret-value";go()</script>', '<script>document.cookie …</script>'],
  ])('removes the cookie from %s', (_name, text, redacted) => {
    expect(redact(text)).toBe(redacted)
  })

  it('leaves text without the account name or a cookie as it is', () => {
    expect(redact('server.mjs: there, no cookie')).toBe('server.mjs: there, no cookie')
  })
})

describe('an answer of the host in the log', () => {
  it('is described without the account name and without a command', () => {
    const line = describeAnswer(
      { contentType: '::error::a', location: '/home/jan/x', server: 'jan##[b]', status: 301 },
      'jan',
    )

    expect(line).toContain('status 301, content-type: ')
    expect(line).toContain('redirects to: /home/…/x')
    expect(line).not.toMatch(/jan|::|##\[/)
  })

  it('is cut short without half of the account name at the cut, as one line without a command', () => {
    expect(shorten('abcjan::def', 4, 'jan')).toBe('abc……')
    expect(shorten('a\n::b', 10)).toBe('a\\n:\\u003ab')
  })

  it('shows its start without half of the account name at the cut, and its whole length', () => {
    const body = `${'a'.repeat(498)}jan-and-more`
    const line = excerpt(body, 'jan')

    expect(line).toBe(`Its body (the first 500 of ${body.length} characters): "${'a'.repeat(498)}…-"`)
  })
})
