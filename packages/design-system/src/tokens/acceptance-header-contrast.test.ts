import { describe, expect, it } from 'vitest'

import { contrast, role } from './colourRoles'

describe.each(['light', 'dark'] as const)('the red header of the test environment in %s', (theme) => {
  const header = role('background-header-acceptance')[theme]
  const submenu = role('background-submenu-acceptance')[theme]

  it('is red-900, with red-800 for the bar of sub-pages', () => {
    expect([header, submenu]).toEqual(['#641114', '#861116'])
  })

  it('keeps the text at 4,5:1', () => {
    expect(contrast(role('text-on-header')[theme], header)).toBeGreaterThanOrEqual(4.5)
    expect(contrast(role('text-on-header-secondary')[theme], header)).toBeGreaterThanOrEqual(4.5)
    expect(contrast(role('text-on-header')[theme], submenu)).toBeGreaterThanOrEqual(4.5)
  })

  it('keeps the focus ring, the line of the current page and the quiet icon at 3:1', () => {
    for (const bar of [header, submenu]) {
      expect(contrast(role('focus-on-header')[theme], bar)).toBeGreaterThanOrEqual(3)
      expect(contrast(role('accent-on-header')[theme], bar)).toBeGreaterThanOrEqual(3)
    }

    expect(contrast(role('icon-on-header-acceptance-quiet')[theme], header)).toBeGreaterThanOrEqual(3)
  })
})
