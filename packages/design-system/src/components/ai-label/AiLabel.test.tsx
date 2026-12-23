import { render, screen } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { contrast, fallback, role } from '../../tokens/colourRoles'
import { AiLabel } from './AiLabel'

// The CSS is read as text: jsdom doesn't apply rules in a cascade layer.
const css = readFileSync(join(import.meta.dirname, 'ai-label.css'), 'utf8').replaceAll(/\/\*[\s\S]*?\*\//gu, '')

describe('AiLabel', () => {
  it('says the words, with a spark that assistive technology skips', () => {
    const { container } = render(<AiLabel />)

    expect(screen.getByText('Gegenereerd door AI').textContent).toBe('Gegenereerd door AI')
    expect(container.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true')
  })

  // The spark is 6,698:1 on the page in light: 6,7:1 as WCAG tools round it.
  it.each(['background-page', 'background-surface'])('reads well on the %s in light and in dark', (background) => {
    for (const theme of ['light', 'dark'] as const) {
      expect(contrast(role('text-secondary')[theme], role(background)[theme]), theme).toBeGreaterThanOrEqual(6)
      expect(contrast(role('icon-spark')[theme], role(background)[theme]), theme).toBeGreaterThanOrEqual(6.69)
    }
  })

  it('keeps the spark of the light theme without light-dark()', () => {
    expect(fallback('icon-spark')).toBe(role('icon-spark').light)
  })

  it('moves to the next line as a whole, and has the colour of secondary text', () => {
    expect(css).toMatch(/\.hf-ai-label \{[^}]*color: var\(--hf-colour-text-secondary\);[^}]*display: inline-block;/u)
    expect(css).toMatch(/\.hf-ai-label > \.hf-icon \{\s*color: var\(--hf-colour-icon-spark\);/u)
  })
})
