import { render } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { NavigationBar } from '../navigation/NavigationBar'
import { Page } from './Page'

const css = readFileSync(join(import.meta.dirname, 'page.css'), 'utf8')

describe('Page appearance="acceptance"', () => {
  it('has a bar of sub-pages that stands alone as a child of the page, where the rule reaches it', () => {
    const { container } = render(
      <Page appearance="acceptance">
        <NavigationBar label="Beheer" subitems={[{ href: '#a', label: 'Start' }]} />
      </Page>,
    )

    expect(container.querySelector('.hf-page-acceptance > .hf-navigation-bar-alone')).not.toBeNull()
  })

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

  it('sets the red roles on the strip, the header, the menu and the dark bar of sub-pages alone', () => {
    const [, selectors = '', rule] = css.match(/\n {2}(\.hf-page-acceptance > [^{]*?) \{([^}]*)\}/) ?? []

    expect(selectors.split(',\n  ')).toEqual([
      '.hf-page-acceptance > .hf-navigation-bar-alone:not(.hf-navigation-bar-light)',
      '.hf-page-acceptance > :is(.hf-page-top-edge, .hf-page-header, .hf-navigation-header)',
    ])

    for (const name of [
      'background-header',
      'background-on-header-hover',
      'background-submenu',
      'border-on-header-strong',
      'icon-on-header-quiet',
    ]) {
      expect(rule).toMatch(new RegExp(`--hf-colour-${name}: var\\(--hf-colour-[a-z-]*acceptance[a-z-]*\\);`))
    }

    expect(css.match(/\.hf-page-acceptance/g)).toHaveLength(2)
  })
})

describe('Page appearance="black"', () => {
  it('marks the page for the black theme alone', () => {
    const { container } = render(<Page appearance="black">Zwart</Page>)

    expect(container.firstElementChild?.className).toBe('hf-page hf-page-black')
  })

  it('sets the black roles on the same parts as the red ones', () => {
    const [, selectors = '', rule] = css.match(/\n {2}(\.hf-page-black > [^{]*?) \{([^}]*)\}/) ?? []

    expect(selectors.split(',\n  ')).toEqual([
      '.hf-page-black > .hf-navigation-bar-alone:not(.hf-navigation-bar-light)',
      '.hf-page-black > :is(.hf-page-top-edge, .hf-page-header, .hf-navigation-header)',
    ])

    for (const name of [
      'background-header',
      'background-on-header-hover',
      'background-submenu',
      'border-on-header-strong',
      'icon-on-header-quiet',
    ]) {
      expect(rule).toMatch(new RegExp(`--hf-colour-${name}: var\\(--hf-colour-[a-z-]*black[a-z-]*\\);`))
    }

    expect(css.match(/\.hf-page-black/g)).toHaveLength(2)
  })
})
