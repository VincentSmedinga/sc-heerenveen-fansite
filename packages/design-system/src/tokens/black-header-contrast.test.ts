import { describe, expect, it } from 'vitest'

import { contrast, role } from './colourRoles'

describe.each(['light', 'dark'] as const)('the header of the black theme in %s', (theme) => {
  const header = role('background-header-black')[theme]
  const submenu = role('background-submenu-black')[theme]

  it('is grey-950, with grey-900 for the bar of sub-pages', () => {
    expect([header, submenu]).toEqual(['#12100c', '#211e18'])
  })

  it('keeps the text at 4,5:1', () => {
    expect(contrast(role('text-on-header')[theme], header)).toBeGreaterThanOrEqual(4.5)
    expect(contrast(role('text-on-header-secondary')[theme], header)).toBeGreaterThanOrEqual(4.5)
    expect(contrast(role('text-on-header')[theme], submenu)).toBeGreaterThanOrEqual(4.5)
  })

  it('gives the announcement a lighter black with text at 4,5:1', () => {
    const announcement = role('background-announcement-black')[theme]

    expect(announcement).toBe('#35312a')
    expect(contrast(role('text-on-header')[theme], announcement)).toBeGreaterThanOrEqual(4.5)
  })

  it('keeps the focus ring, the line of the current page and the quiet icon at 3:1', () => {
    for (const bar of [header, submenu]) {
      expect(contrast(role('focus-on-header')[theme], bar)).toBeGreaterThanOrEqual(3)
      expect(contrast(role('accent-on-header')[theme], bar)).toBeGreaterThanOrEqual(3)
    }

    expect(contrast(role('icon-on-header-black-quiet')[theme], header)).toBeGreaterThanOrEqual(3)
  })
})
