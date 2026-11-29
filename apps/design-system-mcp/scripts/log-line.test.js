import { describe, expect, it } from 'vitest'

import { errorAnnotation, logLine } from './log-line.js'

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
  })
})
