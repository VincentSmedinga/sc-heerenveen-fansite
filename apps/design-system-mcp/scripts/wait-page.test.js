import { describe, expect, it } from 'vitest'

import { isWaitPage, isWaitPageAnswer } from './wait-page.js'

const page = '<!DOCTYPE html><html><head><title>One moment, please...</title></head></html>'

describe('the wait page of the host', () => {
  it.each([
    ['as measured', 'text/html', page],
    ['with a character set', 'Text/HTML; charset=UTF-8', page],
    ['with space around the title', 'text/html', '<TITLE data-x="1">\n  One moment, please...\n</TITLE>'],
  ])('is recognised %s', (_name, contentType, body) => {
    expect(isWaitPage(contentType, body)).toBe(true)
  })

  it.each([
    ['another HTML page', 'text/html', '<title>404 Not Found</title>'],
    ['a longer title', 'text/html', '<title>One moment, please... | Site</title>'],
    ['the words outside the title', 'text/html', '<title>Site</title><p>One moment, please...</p>'],
    ['another kind of answer', 'application/json', page],
    ['an answer without a content type', null, page],
  ])('is not %s', (_name, contentType, body) => {
    expect(isWaitPage(contentType, body)).toBe(false)
  })
})

describe('an answer that is the wait page', () => {
  it('has the title in its body and HTML as its content type', () => {
    expect(isWaitPageAnswer({ body: page, contentType: 'text/html', status: 503 })).toBe(true)
  })

  it.each([
    ['no answer', undefined],
    ['an answer whose body did not arrive', { contentType: 'text/html', status: 200 }],
    ['another page', { body: '<title>Site</title>', contentType: 'text/html', status: 200 }],
  ])('is not %s', (_name, answer) => {
    expect(isWaitPageAnswer(answer)).toBe(false)
  })
})
