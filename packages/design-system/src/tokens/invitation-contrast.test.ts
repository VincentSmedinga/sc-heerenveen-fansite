import { describe, expect, it } from 'vitest'

import { contrast, fallback, mixOn, role } from './colourRoles'

describe('the sand of the invitation above the footer', () => {
  it('is sand-700 in light and sand-300 in dark, also without light-dark()', () => {
    expect(role('text-invitation')).toEqual({ dark: '#d6c7ab', light: '#52462d' })
    expect(fallback('text-invitation')).toBe('#52462d')
  })

  it.each(['light', 'dark'] as const)(
    'reaches 4,5:1 on the page and on the stripes above the footer in %s',
    (theme) => {
      const page = role('background-page')[theme]
      const text = role('text-invitation')[theme]

      expect(contrast(text, page)).toBeGreaterThanOrEqual(4.5)

      // The strongest stripe is at most the colour of the footer itself.
      expect(contrast(text, role('background-footer')[theme])).toBeGreaterThanOrEqual(4.5)
      expect(contrast(text, mixOn(role('background-footer')[theme], page, 0.5))).toBeGreaterThanOrEqual(4.5)
    },
  )
})

describe('the form on a warm card', () => {
  it.each(['light', 'dark'] as const)('keeps the labels, the hints and the errors at 4,5:1 in %s', (theme) => {
    const warm = role('background-surface-warm')[theme]

    for (const name of ['text-default', 'text-secondary', 'text-accent']) {
      expect(contrast(role(name)[theme], warm), name).toBeGreaterThanOrEqual(4.5)
    }
  })
})
