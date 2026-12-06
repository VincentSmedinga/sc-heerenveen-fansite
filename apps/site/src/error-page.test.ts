import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

import {
  errorPageOf,
  offlinePageOf,
  offlineText,
  offlineTitle,
  roleColourOf,
  unreachableText,
  unreachableTitle,
} from './error-page'

// The page that scripts/make-error-pages.js writes into public, and what it is made of.
const root = new URL('../../../', import.meta.url)
const read = (file: string) => readFileSync(new URL(file, root), 'utf8')
const colourCss = read('packages/design-system/src/tokens/colour.css')
const sources = {
  colourCss,
  logoSvg: read('packages/design-system/src/assets/logo.svg'),
  themeScript: read('apps/site/public/theme.js'),
}
const committed = read('apps/site/public/storing.html')
const offline = read('apps/site/public/offline.html')

describe('roleColourOf', () => {
  it('resolves a role made of light-dark() to the two scale colours', () => {
    const css = `
      --hf-colour-blue-50: #EFF6FF;
      --hf-colour-blue-900: #04214e;
      --hf-colour-text-heading: light-dark(var(--hf-colour-blue-900), var(--hf-colour-blue-50));
    `

    expect(roleColourOf(css, '--hf-colour-text-heading')).toEqual({ dark: '#eff6ff', light: '#04214e' })
  })

  it('gives a role of one scale colour that colour in both themes', () => {
    const css = '--hf-colour-blue-50: #eff6ff; --hf-colour-text-on-header: var(--hf-colour-blue-50);'

    expect(roleColourOf(css, '--hf-colour-text-on-header')).toEqual({ dark: '#eff6ff', light: '#eff6ff' })
  })

  it('reads the role itself, not a longer one that starts with its name', () => {
    const css = `
      --a-1: #111111; --a-2: #222222; --a-3: #333333;
      --hf-colour-text-link-hover: var(--a-3);
      --hf-colour-text-link: light-dark(var(--a-1), var(--a-2));
    `

    expect(roleColourOf(css, '--hf-colour-text-link')).toEqual({ dark: '#222222', light: '#111111' })
  })

  it('fails when the role is gone, instead of making the page the wrong colour', () => {
    expect(() => roleColourOf('--a-1: #000000;', '--hf-colour-background-page')).toThrow(/--hf-colour-background-page/)
  })
})

describe('storing.html in public', () => {
  it('is what scripts/make-error-pages.js makes now: run `pnpm --filter site error-pages` and commit it', () => {
    expect(committed).toBe(errorPageOf(sources))
  })

  it('loads no other file: no link, no src, no url() and no @import, so it works when the app is gone', () => {
    expect(committed).not.toMatch(/<link\b|\ssrc=|url\(\s*['"]?(?!#)|@import|@font-face/i)
  })

  it('links only to the forum and to its own address, so "Probeer het opnieuw" opens the address again', () => {
    expect([...committed.matchAll(/href="([^"]*)"/g)].map((match) => match[1])).toEqual([
      // The logo's own shield, inside the SVG.
      ...[...committed.matchAll(/<use href="(#[^"]+)"/g)].map((match) => match[1]),
      'https://forum.heerenveen.org',
      '',
    ])
    expect(committed).toContain('<a href="">Probeer het opnieuw</a>')
  })

  it('is in Dutch, has the name of the site in its title and keeps out of search engines', () => {
    expect(committed).toContain('<html lang="nl">')
    expect(committed).toContain('<title>De site doet het even niet – sc Heerenveen Fansite</title>')
    expect(committed).toContain('<meta name="robots" content="noindex">')
  })

  it('has a header with the logo, a main with one h1 and the text', () => {
    expect(committed.match(/<header>/g)).toHaveLength(1)
    expect(committed.match(/<main>/g)).toHaveLength(1)
    expect(committed.match(/<h1>/g)).toHaveLength(1)
    expect(committed).toContain('aria-label="sc Heerenveen Fansite"')
    expect(committed).toContain('<h1>De site doet het even niet</h1>')
    expect(committed).toContain(
      'Dat ligt aan ons, niet aan jou. Probeer het over een paar minuten opnieuw. Lukt het dan nog niet, meld het dan op <a href="https://forum.heerenveen.org">het forum</a>.',
    )
  })

  it('breaks a long word of the h1 as the headings of the site do, with a hyphen on a phone with large text', () => {
    expect(committed).toMatch(/\n {6}h1 \{[^}]*overflow-wrap: anywhere;/)
    // The hyphen is for all text, as body.css does on the site.
    expect(committed).toMatch(
      /@media \(width < 20em\) \{\s*body \{\s*hyphens: auto;\s*@supports \(hyphenate-limit-chars: 6 3 3\) \{\s*hyphenate-limit-chars: 6 3 3;/,
    )
  })

  it('has the colours of the roles of the design system, in light and in dark', () => {
    const page = roleColourOf(colourCss, '--hf-colour-background-page')
    const header = roleColourOf(colourCss, '--hf-colour-background-header')

    expect(committed).toContain(`--page: ${page.light};`)
    expect(committed).toContain(`--page: ${page.dark};`)
    expect(committed).toContain(`--header: ${header.light};`)
    expect(committed).toContain(`--header: ${header.dark};`)
  })

  it('follows the choice of the theme switch, with the key that public/theme.js reads', () => {
    expect(committed).toContain("localStorage.getItem('fansite-theme')")
    expect(committed).toContain(":root[data-theme='dark']")
    expect(committed).toContain(":root:not([data-theme='light'])")
  })
})

describe('offline.html in public', () => {
  const main = offline.slice(offline.indexOf('<main>'), offline.indexOf('</main>'))

  it('is what scripts/make-error-pages.js makes now: run `pnpm --filter site error-pages` and commit it', () => {
    expect(offline).toBe(offlinePageOf(sources))
  })

  it('has the same form as storing.html: the head with its colours and script, and the header', () => {
    const shell = (page: string) => page.slice(0, page.indexOf('<main>')).replace(/<title>.*<\/title>/, '')

    expect(shell(offline)).toBe(shell(committed))
  })

  it('loads no other file: no link, no src, no url() and no @import, so the worker needs to keep nothing else', () => {
    expect(offline).not.toMatch(/<link\b|\ssrc=|url\(\s*['"]?(?!#)|@import|@font-face/i)
  })

  it('links only to its own address, so "Probeer het opnieuw" opens the address the visitor opened', () => {
    expect([...offline.matchAll(/href="([^"]*)"/g)].map((match) => match[1])).toEqual([
      ...[...offline.matchAll(/<use href="(#[^"]+)"/g)].map((match) => match[1]),
      '',
    ])
    expect(offline).toContain('<p><a href="">Probeer het opnieuw</a></p>')
  })

  it('is in Dutch, keeps out of search engines and has the title of the text without JavaScript', () => {
    expect(offline).toContain('<html lang="nl">')
    expect(offline).toContain('<meta name="robots" content="noindex">')
    expect(offline).toContain(`<title>${unreachableTitle} – sc Heerenveen Fansite</title>`)
  })

  it('has one h1 and, in the HTML, the text for a network without an answer', () => {
    expect(offline.match(/<h1>/g)).toHaveLength(1)
    expect(unreachableTitle).toBe('De site is nu niet bereikbaar')
    expect(unreachableText).toBe(
      'Misschien ligt het aan je verbinding, bijvoorbeeld wifi zonder internet. Of de site is even helemaal weg. Probeer het over een paar minuten opnieuw.',
    )
    expect(main).toContain(`<h1>${unreachableTitle}</h1>\n        <p>${unreachableText}</p>`)
  })

  it('swaps in the offline text right after it, when the browser says it has no network, and reloads when it has one', () => {
    const script = main.slice(main.indexOf('</div>'))

    expect(offlineTitle).toBe('Je bent offline')
    expect(offlineText).toBe(
      'Je apparaat heeft nu geen verbinding met internet. Zodra die er weer is, laadt de pagina vanzelf.',
    )
    expect(script).toMatch(/^<\/div>\s*<script>\s*if \(!navigator\.onLine\) \{/)
    expect(script).toContain(`document.title = '${offlineTitle} – sc Heerenveen Fansite'`)
    expect(script).toContain(`document.querySelector('h1').textContent = '${offlineTitle}'`)
    expect(script).toContain(`document.querySelector('main p').textContent = '${offlineText}'`)
    expect(script).toContain("addEventListener('online', () => location.reload())")
  })

  it('follows the choice of the theme switch, as storing.html does', () => {
    expect(offline).toContain("localStorage.getItem('fansite-theme')")
    expect(offline).toContain(":root[data-theme='dark']")
  })
})
