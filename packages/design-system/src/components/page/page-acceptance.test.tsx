import { render } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { Page } from './Page'

const css = readFileSync(join(import.meta.dirname, 'page.css'), 'utf8')

describe('Page appearance="acceptance"', () => {
  it('marks the page, and a page without it is not marked', () => {
    const { container } = render(
      <>
        <Page appearance="acceptance">Test</Page>
        <Page>Echt</Page>
      </>,
    )
    const [marked, plain] = [...container.children]

    expect(marked?.classList).toContain('hf-page-acceptance')
    expect(plain?.classList).not.toContain('hf-page-acceptance')
  })

  it('sets the red roles on the strip, the header and the main menu, and on nothing else', () => {
    const rule = css.match(
      /\.hf-page-acceptance > :is\(\.hf-page-top-edge, \.hf-page-header, \.hf-navigation-header\) \{([^}]*)\}/,
    )?.[1]

    for (const name of [
      'background-header',
      'background-on-header-hover',
      'background-submenu',
      'border-on-header-strong',
      'icon-on-header-quiet',
    ]) {
      expect(rule).toMatch(new RegExp(`--hf-colour-${name}: var\\(--hf-colour-[a-z-]*acceptance[a-z-]*\\);`))
    }

    expect(css.match(/\.hf-page-acceptance/g)).toHaveLength(1)
  })
})
