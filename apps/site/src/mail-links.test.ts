import { describe, expect, it } from 'vitest'

// The source of every file of the site a visitor can get: Beheer and the tests are left out.
const sources = import.meta.glob<string>(
  ['./**/*.{ts,tsx}', '!./**/*.test.{ts,tsx}', '!./beheer/**', '!./app/beheer/**'],
  {
    eager: true,
    import: 'default',
    query: '?raw',
  },
)

describe('links that open a mail', () => {
  it('are only in the message that a form could not be sent', () => {
    const withLink = Object.entries(sources).filter(([, source]) => /mailto:|mailtoHref\(/.test(source))

    expect(withLink.map(([path]) => path).sort()).toEqual(['./SendFailure.tsx', './mailto.ts'])
  })
})
