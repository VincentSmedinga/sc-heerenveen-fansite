import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

// Without the comments, which mention the rules in words.
const strip = (text: string) => text.replace(/\/\*.*?\*\//gs, '')
const file = strip(readFileSync(join(import.meta.dirname, 'navigation.css'), 'utf8'))
// The rules for the screen: the ones for paper come last, and are tested at the end.
const css = file.slice(0, file.indexOf('@layer hf.print'))
// The part of the file about the bar of sub-pages, which comes last.
const sub = css.slice(css.indexOf('  .hf-navigation-bar {'))
const shortcuts = strip(readFileSync(join(import.meta.dirname, '../page/shortcuts.css'), 'utf8'))
const typography = strip(readFileSync(join(import.meta.dirname, '../../tokens/typography.css'), 'utf8'))
const colours = strip(readFileSync(join(import.meta.dirname, '../../tokens/colour.css'), 'utf8'))

// jsdom has no cascade layers, so the test reads the text of the file.
const rule = (selector: string, text = css) =>
  text.match(
    new RegExp(
      String.raw`\n  ${selector.replace('.', String.raw`\.`)} \{([^{}]*(?:\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\}[^{}]*)*)\}`,
    ),
  )?.[1] ?? ''

describe('the colours of the bar of sub-pages', () => {
  it('comes from the roles in the tokens, and no colour is written in the file', () => {
    expect(css).not.toMatch(/#[0-9a-f]{3,8}\b|rgb\(|hsl\(|oklch\(|color-mix\(/i)
    expect(css).not.toMatch(/--hf-colour-(blue|red|grey|sand|steel)-\d+/)
    expect(sub.match(/var\(--hf-colour-[a-z-]+\)/g)?.sort()).toEqual(
      [
        'var(--hf-colour-accent-on-header)',
        'var(--hf-colour-accent-shortcuts)',
        'var(--hf-colour-background-submenu-light-pressed)',
        'var(--hf-colour-background-surface-strong)',
        'var(--hf-colour-text-link)',
        'var(--hf-colour-text-link-hover)',
        'var(--hf-colour-background-submenu)',
        'var(--hf-colour-background-submenu)',
        'var(--hf-colour-background-submenu-pressed)',
        'var(--hf-colour-focus-on-header)',
        'var(--hf-colour-text-on-header)',
        'var(--hf-colour-text-submenu-link-hover)',
        'var(--hf-colour-text-submenu-link-hover)',
      ].sort(),
    )
  })

  it('has a role of its own for the surface: a tint of the header, a step lighter, in both themes', () => {
    expect(colours).toContain(
      '--hf-colour-background-submenu: light-dark(var(--hf-colour-blue-800), var(--hf-colour-blue-700));',
    )
    expect(colours).toContain(
      '--hf-colour-background-header: light-dark(var(--hf-colour-blue-900), var(--hf-colour-blue-800));',
    )
    expect(colours).toContain(
      '--hf-colour-background-shortcuts: light-dark(var(--hf-colour-sand-100), var(--hf-colour-blue-900));',
    )
  })

  it('has the light value in the block for browsers without light-dark()', () => {
    expect(colours).toMatch(
      /@supports not \(color: light-dark\(#000, #fff\)\) \{[\s\S]*--hf-colour-background-submenu: var\(--hf-colour-blue-800\);/,
    )
  })

  it('has the links in the text of the header, white under the mouse, with a see-through fill', () => {
    expect(colours).toContain('--hf-colour-text-on-header: var(--hf-colour-blue-50);')
    expect(colours).toContain('--hf-colour-text-submenu-link-hover: var(--hf-colour-white);')
    expect(colours).toContain(
      '--hf-colour-background-submenu-pressed: color-mix(in srgb, var(--hf-colour-blue-50) 10%, transparent);',
    )
  })
})

describe('the bar of sub-pages in navigation.css', () => {
  // What the two bars have in common, and what only the bar in the menu has.
  const common = rule('.hf-navigation-bar')
  const bar = common + rule('.hf-navigation-header .hf-navigation-bar')

  it('is on the colour of its own role, with no line under it or above it, and as wide as the page', () => {
    expect(bar).toContain('background-color: var(--hf-colour-background-submenu);')
    expect(bar).toContain('display: flex;')
    expect(bar).not.toMatch(/border-(block|inline|top|bottom)|border:|outline/)
    // The only shadow is the colour that carries on to the edge of the window.
    expect(bar.match(/box-shadow:[^;]*;/g)).toEqual(['box-shadow: 0 0 0 100vmax var(--hf-colour-background-submenu);'])
    expect(bar).not.toMatch(/max-inline-size|max-width|(?<![a-z-])inline-size:/)
  })

  it('has the ring of the header, set on the band of the menu that the bar is in, and on the bar itself', () => {
    expect(rule('.hf-navigation-header')).toContain('--hf-colour-focus: var(--hf-colour-focus-on-header);')
    expect(common).toContain('--hf-colour-focus: var(--hf-colour-focus-on-header);')
  })

  it('puts the text of the first link on the inset of the page, in line with the logo and the menu', () => {
    expect(rule('.hf-navigation-header')).toContain(
      '--hf-navigation-inset-start: max(var(--hf-page-inset), env(safe-area-inset-left, 0px));',
    )
    expect(rule('.hf-navigation-header')).toContain(
      '--hf-navigation-gutter-start: max(var(--hf-page-margin), env(safe-area-inset-left, 0px));',
    )
    expect(bar).toContain('padding-inline: calc(var(--hf-navigation-gutter-start) - var(--hf-space-s))')
    expect(bar).toContain('env(safe-area-inset-right, 0);')
    expect(css).toContain('padding-inline: var(--hf-space-s);')
  })

  it('is as wide as the window although the menu above it keeps to the inset, with no percentage in its margins', () => {
    expect(bar).toContain('flex: 0 0 calc(100% + var(--hf-navigation-gutter-start) + var(--hf-navigation-gutter-end));')
    expect(bar).toContain(
      'margin-inline: calc(-1 * var(--hf-navigation-gutter-start)) calc(-1 * var(--hf-navigation-gutter-end));',
    )
    // A percentage in the margin of a flex item is of the nav without its padding.
    expect(bar).not.toMatch(/margin-inline:[^;]*(--hf-page-inset|%)/)
  })

  it('colours the rest of the way to the edge with a shadow that spreads far and is cut off above and below', () => {
    expect(bar).toContain('box-shadow: 0 0 0 100vmax var(--hf-colour-background-submenu);')
    expect(bar).toContain('clip-path: inset(0 -100vmax);')
  })

  it('ends its row at the edge of the column where the page is wider than its column, as the bar of anchors does', () => {
    expect(bar).toMatch(/@media \(width >= 66rem\) \{\s*padding-inline-end: var\(--hf-navigation-gutter-end\);/)
  })

  it('comes after all the links of the menu, whichever row the link of its item is on, with the space of the menu above it', () => {
    expect(bar).toContain('order: 1;')
    expect(bar).toContain('margin-block: var(--hf-navigation-space-end) calc(-1 * var(--hf-navigation-space-end));')
    expect(rule('.hf-navigation-header')).toContain('padding-block-end: var(--hf-navigation-space-end);')
  })

  it('never sticks and is never gone, at any width', () => {
    expect(css).not.toMatch(/sticky|fixed|position:|inset-block-start|z-index/)
    expect(sub).not.toMatch(/display: none|visibility|@media \(width >=? 52rem\)/)
    expect(css).not.toMatch(/visibility|@media \(width >=? 52rem\)/)
    expect(css).not.toContain('scroll-padding-block-start')
  })

  it('leaves the stuck bar of anchors its room, which only that bar needs', () => {
    expect(shortcuts).toMatch(/html:has\(\.hf-page-shortcuts\) \{\s*scroll-padding-block-start/)
    expect(shortcuts).not.toContain('submenu')
  })
})

describe('the bar on its own in navigation.css', () => {
  const common = rule('.hf-navigation-bar')
  const inMenu = rule('.hf-navigation-header .hf-navigation-bar')
  const alone = rule('.hf-navigation-bar-alone')

  it('has the tint, the row and the ring in the rule that both bars share, and nothing of the band of the menu', () => {
    expect(common).toContain('background-color: var(--hf-colour-background-submenu);')
    expect(common).toContain('display: flex;')
    expect(common).not.toMatch(/--hf-navigation-|(?<![a-z-])(flex|order):|margin|clip-path|box-shadow|padding/)
  })

  it('keeps what hangs on the band of the menu in a rule of its own, which the bar on its own does not need', () => {
    for (const property of ['box-shadow', 'clip-path', 'flex', 'margin-block', 'margin-inline', 'order']) {
      expect(inMenu).toContain(`${property}:`)
      expect(alone).not.toContain(`${property}:`)
    }
    expect(inMenu).toContain('--hf-navigation-gutter-start')
  })

  it('depends on nothing of the band of the menu', () => {
    expect(alone).not.toMatch(/--hf-navigation-|hf-navigation-header/)
    expect(common).not.toContain('hf-navigation-header')
    expect(alone).toContain('--hf-page-inset')
  })

  it('puts the text of the first link on the inset of the page, and keeps clear of a notch on both sides', () => {
    expect(alone).toContain(
      'padding-inline: calc(max(var(--hf-page-inset), env(safe-area-inset-left, 0px)) - var(--hf-space-s))',
    )
    expect(alone).toContain('env(safe-area-inset-right, 0px)')
  })

  it('has a list at least as wide as its row, so the button comes to rest at the end', () => {
    const list = rule('.hf-page-shortcuts-list.hf-navigation-bar-list')

    expect(list).toContain('box-sizing: border-box;')
    expect(list).toContain('min-inline-size: 100%;')
    // Only the bar of anchors wraps the list, at 20em (shortcuts.css).
    expect(list).not.toContain('flex-wrap')
  })

  it('runs its row on to the edge under 66rem, with the margin of the page after the button', () => {
    expect(alone).toMatch(/@media \(20em < width < 66rem\) \{\s*padding-inline-end: env\(safe-area-inset-right, 0\);/)
    expect(rule('.hf-page-shortcuts-list.hf-navigation-bar-list')).toMatch(
      /@media \(20em < width < 66rem\) \{\s*padding-inline-end: var\(--hf-page-margin\);/,
    )
  })

  it('has a lighter second bar: the strong surface, links in the colour of links, its own ring and line', () => {
    expect(rule('.hf-navigation-bar-light')).toContain('background-color: var(--hf-colour-background-surface-strong);')
    expect(rule('.hf-navigation-bar-light')).toContain('--hf-colour-focus: revert-layer;')
    const link = rule('.hf-navigation-bar-light')

    expect(link).toContain('--hf-colour-text-on-header: var(--hf-colour-text-link);')
    expect(link).toContain('--hf-colour-accent-on-header: var(--hf-colour-accent-shortcuts);')
  })

  it('keeps the margin of the page at the end at 20em and ends at the edge of the column from 66rem', () => {
    expect(alone).toContain('max(var(--hf-page-margin), env(safe-area-inset-right, 0px))')
    expect(alone).toMatch(
      /@media \(width >= 66rem\) \{\s*padding-inline-end: max\(var\(--hf-page-inset\), env\(safe-area-inset-right, 0px\)\);/,
    )
  })

  it('wraps at 20em like the bar in the menu, with the end of the row at the margin of the page', () => {
    const narrow = css.match(/@media \(width <= 20em\) \{(.*)\n\s*\}\n\}/s)?.[1] ?? ''

    expect(narrow).toMatch(/\.hf-navigation-bar-alone \{\s*padding-inline-end: max\(var\(--hf-page-margin\)/)
    expect(narrow).toMatch(/\.hf-navigation-header \.hf-navigation-bar,/)
  })

  it('lets a link that does not fit run over more lines at 20em, at least 36 pixels high (#2016)', () => {
    const narrow = css.match(/@media \(width <= 20em\) \{(.*)\n\s*\}\n\}/s)?.[1] ?? ''
    const link = narrow.match(/\.hf-navigation-bar \.hf-navigation-sublink \{([^}]*)\}/)?.[1] ?? ''

    expect(link).toContain('white-space: normal;')
    expect(link).toContain('overflow-wrap: anywhere;')
    expect(link).toContain('block-size: auto;')
    expect(link).toContain('min-block-size: 2.25rem;')
    // Room for the focus ring, which is inside the link.
    expect(link).toContain('padding-block: var(--hf-space-xs);')
  })

  it('puts the button at the end of the last line, and keeps it a pill', () => {
    expect(css).toMatch(/\.hf-navigation-bar-end \{[^}]*margin-inline-start: auto/)
    expect(css).toMatch(/:where\(\.hf-navigation-bar-end \.hf-navigation-sublink\) \{[^}]*border: 0/)
  })
})

describe('a sub-page link in navigation.css', () => {
  const link = rule('.hf-navigation-sublink')

  it('is 36 pixels high at the usual text size with the corners of a card, of 1rem in regular weight, on one line', () => {
    expect(link).toContain('block-size: 2.25rem;')
    expect(link).toContain('border-radius: 0.5rem;')
    expect(link).toContain('font-size: var(--hf-submenu-font-size);')
    expect(typography).toContain('--hf-submenu-font-size: 1rem;')
    expect(link).toContain('font-weight: var(--hf-submenu-font-weight);')
    expect(link).toContain('white-space: nowrap;')
    expect(link).toContain('color: var(--hf-colour-text-on-header);')
  })

  it('has no underline at rest, and it appears under the mouse only where there is one', () => {
    expect(link).toContain('text-decoration-line: none;')
    expect(link).toMatch(/@media \(hover: hover\) \{\s*&:hover \{[^}]*text-decoration-line: underline;/)
    expect(link).toMatch(
      /@media \(hover: hover\) \{\s*&:hover \{[^}]*color: var\(--hf-colour-text-submenu-link-hover\);/,
    )
    expect(link).not.toMatch(/}\s*&:hover/)
  })

  it('gets the same fill when pressed and with the focus, and no flash of the browser', () => {
    expect(link).toMatch(
      /&:is\(:active, :focus-visible\) \{[^}]*background-color: var\(--hf-colour-background-submenu-pressed\);/,
    )
    expect(link).toContain('-webkit-tap-highlight-color: transparent;')
  })

  it('changes colour and fill with the motion tokens, so reduced motion takes the change away', () => {
    expect(link).toContain('color var(--hf-motion-duration-short) var(--hf-motion-ease-change)')
    expect(link).toContain('background-color var(--hf-motion-duration-quick) var(--hf-motion-ease-change)')
    expect(css).not.toMatch(/\d(ms|s)\b/)
  })

  it('draws the focus ring inside the link, its width and colour left to the base styles', () => {
    expect(link).toMatch(/&:focus-visible \{\s*outline-offset: -0\.1875rem;\s*\}/)
    expect(css).not.toMatch(/outline(?!-offset: -0\.1875rem;)/)
  })

  const current = link.match(/&:is\(\[aria-current='page'\], \[aria-current='true'\]\) \{(.*)\n {4}\}/s)?.[1] ?? ''

  it('tells the current page by the heavier submenu weight and the red line of the menu, 3px thick, and not by colour alone', () => {
    expect(current).toContain('font-weight: var(--hf-submenu-current-font-weight);')
    expect(current).toContain('text-decoration-color: var(--hf-colour-accent-on-header);')
    expect(current).toContain('text-decoration-line: underline;')
    expect(current).toContain('text-decoration-thickness: 3px;')
    expect(current).toContain('text-decoration-skip-ink: none;')
    expect(current).toContain('text-underline-offset: 0.35em;')
  })

  it('draws the line as the underline of the text, so it stays in forced colours', () => {
    expect(current.replace(/&:is\(:active, :focus-visible\) \{[^}]*\}/, '')).not.toMatch(
      /border|box-shadow|background|outline/,
    )
    expect(css).not.toContain('forced-color-adjust')
  })

  it('keeps its line under the mouse, because the rule of the current page comes after the one of the mouse', () => {
    expect(link.indexOf("&:is([aria-current='page'], [aria-current='true'])")).toBeGreaterThan(link.indexOf('&:hover'))
    expect(link.indexOf("&:is([aria-current='page'], [aria-current='true'])")).toBeGreaterThan(
      link.indexOf('&:is(:active, :focus-visible)'),
    )
  })

  it('has no fill on the current page, pressed or with the focus, where the line would drop under 3:1', () => {
    expect(current).toMatch(/&:is\(:active, :focus-visible\) \{\s*background-color: transparent;/)
  })
})

describe('a link of a menu in navigation.css', () => {
  const link = rule('.hf-navigation-link')

  it('has the focus ring inside the link in the main menu, and outside it in a menu elsewhere', () => {
    expect(rule('.hf-navigation-header .hf-navigation-link')).toMatch(
      /&:focus-visible \{\s*outline-offset: -0\.1875rem;\s*\}/,
    )
    expect(link).not.toMatch(/outline/)
  })

  it('is 0.5rem wider than its word on each side and takes it back, so the word stays where it was', () => {
    expect(link).toContain('padding-inline: var(--hf-navigation-link-inset, var(--hf-space-s));')
    expect(link).toContain('margin-inline: calc(-1 * var(--hf-navigation-link-inset, var(--hf-space-s)));')
    expect(link).toContain('border-radius: 0.5rem;')
  })

  it('gets the fill when pressed and with the focus, but not on the current page', () => {
    expect(link).toContain(
      "&:where(:active, :focus-visible):where(:not([aria-current='page'], [aria-current='true'])) {",
    )
    expect(link).toContain('background-color: var(--hf-navigation-fill);')
    expect(link).toContain('--hf-navigation-fill: var(--hf-colour-background-footer-pressed);')
    expect(css).toContain('--hf-navigation-fill: var(--hf-colour-background-header-pressed);')
  })

  it('turns the flash of the browser off, and fades the fill with the quick motion token', () => {
    expect(link).toContain('-webkit-tap-highlight-color: transparent;')
    expect(link).toContain('transition: background-color var(--hf-motion-duration-quick) var(--hf-motion-ease-change);')
  })

  it('leaves the row of a menu that scrolls room for the fill and the ring round its links', () => {
    expect(css).toContain('--hf-navigation-row-start: calc(5px + var(--hf-space-s));')
    expect(css).toContain('padding: 5px var(--hf-navigation-row-end) 5px var(--hf-navigation-row-start);')
  })
})

describe('the row of the bar of sub-pages', () => {
  it('is the row and the list of the bar of anchors, so both scroll, snap and fade alike', () => {
    expect(shortcuts).toContain('overflow-x: auto;')
    expect(shortcuts).toContain('animation-timeline: scroll(x self);')
    expect(shortcuts).toContain('scroll-snap-type: x proximity;')
    // A long link may wrap (overflow-wrap), but nothing here scrolls of its own: the main menu
    // with `scrolls` only says where its links snap.
    expect(css).not.toMatch(/overflow(?!-wrap)|mask-image|scroll-snap-type|animation:|animation-name/)
  })
})

describe('the wrapped bar in navigation.css', () => {
  const narrow = css.match(/@media \(width <= 20em\) \{(.*)\n\s*\}\n\}/s)?.[1] ?? ''

  it('wraps at the same 20em as the bar of anchors, which wraps the row and the list', () => {
    expect(shortcuts).toMatch(/@media \(width <= 20em\) \{[\s\S]*\.hf-page-shortcuts-row \{[^}]*overflow: visible;/)
    expect(narrow).toContain('padding-inline-end: max(var(--hf-page-margin), env(safe-area-inset-right, 0px));')
  })

  it('does not pull the list back, since there is no label to line up with', () => {
    expect(narrow).toMatch(/\.hf-navigation-bar \.hf-page-shortcuts-list \{[^}]*margin-inline-start: 0;/)
  })
})

describe('the main menu in navigation.css', () => {
  const band = rule('.hf-navigation-header')
  const link = rule('.hf-navigation-header .hf-navigation-link')

  it('is a band on the colour of the header, so it is one blue with the header above it', () => {
    expect(band).toContain('background-color: var(--hf-colour-background-header);')
    expect(band).toContain('display: flex;')
    expect(band).toContain('flex-wrap: wrap;')
    expect(band).toContain('gap: 0 var(--hf-space-m);')
  })

  it('has the inset of the page at both sides, and the same space under the links as the header used to keep', () => {
    expect(band).toContain('padding-inline: var(--hf-navigation-inset-start) var(--hf-navigation-inset-end);')
    expect(band).toContain('--hf-navigation-space-end: var(--hf-space-s);')
    expect(band).toContain('--hf-navigation-inset-end: max(var(--hf-page-inset), env(safe-area-inset-right, 0px));')
  })

  it('has a thin line above the links that stops at the inset, and that stays in forced colours', () => {
    expect(band).toMatch(/&::before \{[^}]*border-block-start: 1px solid var\(--hf-colour-border-on-header\);/)
    expect(band).toMatch(/&::before \{[^}]*flex: 0 0 100%;/)
    expect(band).toMatch(/&::before \{[^}]*margin-block-end: calc\(var\(--hf-space-s\) - 1px\);/)
    expect(band).toMatch(/&::before \{[^}]*order: -1;/)
    expect(band).not.toMatch(/&::before \{[^}]*background/)
  })

  it('takes no box for the list and its items, so the bar can go under the links', () => {
    expect(css).toMatch(
      /\.hf-navigation-header \.hf-navigation-list,\s*\.hf-navigation-header \.hf-navigation-list > li \{\s*display: contents;/,
    )
  })

  it('keeps the last link, the forum, on the right from 30rem', () => {
    expect(css).toMatch(
      /\.hf-navigation-header \.hf-navigation-list > li:last-child > \.hf-navigation-link \{\s*@media \(width >= 30rem\) \{\s*margin-inline-start: auto;\s*\}\s*\}/,
    )
    // No other rule of the row gives a link an auto margin, which pulls it apart below 30rem.
    expect(css.slice(0, css.indexOf('  .hf-navigation-folded {')).match(/margin[a-z-]*:[^;]*auto/g)).toHaveLength(1)
  })

  it('has 1rem between the links from 30rem, with no other way to place them', () => {
    const everywhere = band.replace(/@media[^{]*\{[^{}]*\}/g, '')

    expect(everywhere.match(/(?<![a-z-])gap:[^;]*;/g)).toEqual(['gap: 0 var(--hf-space-m);'])
    expect(everywhere).not.toMatch(/column-gap|justify-content/)
  })

  it('spreads the links evenly over the width below 30rem, at least 0.5rem apart', () => {
    const narrow = band.match(/@media \(width < 30rem\) \{([^{}]*)\}/)?.[1] ?? ''

    expect(narrow).toContain('justify-content: space-between;')
    expect(narrow).toContain('column-gap: var(--hf-space-s);')
  })

  it('puts the links in the lightest colour of the header, and the current one in red-underlined, heavier weight', () => {
    expect(link).toContain('color: var(--hf-colour-text-on-header);')
    expect(link).toMatch(
      /&:is\(\[aria-current='page'\], \[aria-current='true'\]\) \{[^}]*font-weight: var\(--hf-menu-current-font-weight\);/,
    )
    expect(link).toMatch(/&:is\([^)]*\) \{[^}]*text-decoration-color: var\(--hf-colour-accent-on-header\);/)
    expect(link).toMatch(/&:is\([^)]*\) \{[^}]*text-decoration-thickness: 3px;/)
  })

  it('marks the item of the current sub-page like the current page in the footer too, in the plain row', () => {
    expect(rule('.hf-navigation-link')).toMatch(
      /&:is\(\[aria-current='page'\], \[aria-current='true'\]\) \{[^}]*font-weight: var\(--hf-submenu-current-font-weight\);/,
    )
  })
})

describe('the button Meer in navigation.css', () => {
  const folded = css.slice(css.indexOf('  .hf-navigation-folded {'), css.indexOf('  .hf-navigation-bar {'))
  const query = (condition: string) =>
    folded.match(new RegExp(String.raw`@container hf-navigation \(${condition}\) \{(.*?)\n  \}`, 's'))?.[1] ?? ''

  it('is in a container query of the nav, which is the container only when the menu is folded', () => {
    expect(rule('.hf-navigation-folded')).toContain('container: hf-navigation / inline-size;')
    expect(css.match(/container-type|container-name|container:/g)).toHaveLength(1)
  })

  it('has the two widths in the queries only, which a custom property can not be: 44rem for the row, 20rem for the page behind the button', () => {
    expect(css.match(/44rem/g)).toHaveLength(1)
    expect(query('width < 44rem')).not.toBe('')
    expect(css.match(/20rem/g)).toHaveLength(2)
    expect(query('width >= 20rem')).not.toBe('')
    expect(query('width < 20rem')).not.toBe('')
    expect(folded).not.toMatch(/@media/)
  })

  it('is gone with display: none above the 44rem query, so all items stand in the row', () => {
    expect(css).toMatch(/\.hf-navigation-header \.hf-navigation-list > \.hf-navigation-more \{\s*display: none;/)
    expect(query('width < 44rem')).toMatch(/\.hf-navigation-more \{\s*display: block;/)
  })

  it('is a grid of five columns in the narrow row: first, page behind the button, button, free room, forum', () => {
    const narrow = query('width < 44rem')

    expect(narrow).toContain('display: grid;')
    expect(narrow).toContain('grid-template-columns: auto auto auto minmax(0, 1fr) auto;')
    expect(narrow).toContain('gap: 0;')
    expect(narrow).toMatch(/li:first-child > \.hf-navigation-link \{\s*grid-area: 1 \/ 1;/)
    expect(narrow).toMatch(/\.hf-navigation-wide-here > \.hf-navigation-link \{\s*grid-area: 1 \/ 2;/)
    expect(narrow).toMatch(/li:last-child > \.hf-navigation-link \{\s*grid-area: 1 \/ 5;/)
  })

  it('starts the list at the column of the button and goes to the edge, with the bar of sub-pages under it', () => {
    const narrow = query('width < 44rem')

    expect(narrow).toMatch(/\.hf-navigation-more \{[^}]*grid-area: 1 \/ 3 \/ auto \/ -1;/)
    expect(narrow).toMatch(/\.hf-navigation-folded \.hf-navigation-bar \{\s*grid-area: 2 \/ 1 \/ auto \/ -1;/)
  })

  it('gives the forum a row of its own under 14rem, so the button does not lie over it, with the bar under that', () => {
    const tight = query('width < 14rem')

    expect(tight).toMatch(
      /li:last-child > \.hf-navigation-link \{\s*grid-area: 2 \/ 1 \/ auto \/ -1;\s*justify-self: end;/,
    )
    expect(tight).toMatch(/\.hf-navigation-folded \.hf-navigation-bar \{\s*grid-area: 3 \/ 1 \/ auto \/ -1;/)
    // After the rules of the row, which it takes the place of.
    expect(css.indexOf('(width < 14rem)')).toBeGreaterThan(css.indexOf('(width < 44rem)'))
  })

  it('shows only the copy of the current page behind the button that fits: in the row, or in the list', () => {
    expect(query('width < 44rem')).toMatch(/> \.hf-navigation-wide \{\s*display: none;/)
    expect(query('width < 44rem')).toMatch(/> \.hf-navigation-wide-here \{\s*display: contents;/)
    expect(query('width >= 20rem')).toMatch(/\.hf-navigation-more-here \{\s*display: none;/)
    expect(query('width < 20rem')).toMatch(/\.hf-navigation-wide-here > \.hf-navigation-link \{\s*display: none;/)
  })

  it('gives the button the red bar and the weight of the current page where the page is only in the list', () => {
    const narrowest = query('width < 20rem')

    expect(narrowest).toContain(':has(.hf-navigation-more-here) .hf-navigation-more-button')
    expect(narrowest).toContain('font-weight: var(--hf-menu-current-font-weight);')
    expect(narrowest).toContain('text-decoration-color: var(--hf-colour-accent-on-header);')
    expect(narrowest).toContain('text-decoration-thickness: 3px;')
  })

  it('takes its colours from tokens, and has the weights of the other links in the menu, and the heavier one for the current page', () => {
    expect(folded.match(/var\(--hf-colour-[a-z-]+\)/g)).toEqual(['var(--hf-colour-accent-on-header)'])
    expect(folded).not.toMatch(/font-weight: (?!var\(--hf-menu-current-font-weight\))/)
    expect(folded.match(/font-weight: [^;]+;/g)).toEqual(['font-weight: var(--hf-menu-current-font-weight);'])
  })

  it('turns the arrow with the motion tokens, down when closed and up when open', () => {
    expect(folded).toMatch(/\.hf-icon \{\s*transform: rotate\(180deg\);/)
    expect(folded).toContain('transition: transform var(--hf-motion-duration-short) var(--hf-motion-ease-change);')
    expect(folded).toMatch(/\[open\] > \.hf-navigation-more-button \.hf-icon \{\s*transform: none;/)
  })

  it('stands the items under each other, with no lines, each at least as high as a link in the row', () => {
    const list = rule('.hf-navigation-more-list')

    expect(list).toContain('list-style: none;')
    expect(list).not.toMatch(/border|outline|box-shadow/)
    expect(list).toMatch(/\.hf-navigation-link \{\s*display: flex;/)
    expect(rule('.hf-navigation-link')).toContain('min-block-size: 2.75rem;')
  })
})

describe('navigation.css on paper', () => {
  const paper = file.slice(css.length)

  it('has no menu: not the main menu, the footer menu or a bar of sub-pages', () => {
    expect(paper).toMatch(/\.hf-navigation,\s*\.hf-navigation-bar \{\s*display: none;\s*\}/u)
  })
})

describe('the main menu that scrolls in navigation.css', () => {
  const block = css.slice(css.indexOf('@media (width > 20em) {\n    :is(.hf-navigation-scrolls'))

  it('has 1rem between the links below 30rem too, where the row is spread', () => {
    const row = block.slice(block.indexOf('.hf-navigation-header:is(.hf-navigation-scrolls'))
    const narrow = row.match(/@media \(width < 30rem\) \{([^{}]*\{[^{}]*\}|[^{}]*)*?\}/)?.[0] ?? ''

    expect(row).toContain('column-gap: var(--hf-space-m);')
    expect(narrow).toContain('justify-content: space-between;')
    expect(narrow).not.toContain('gap')
  })

  it('is one row above 20em, at least as wide as the row, so what fits stands where it did', () => {
    expect(block).toContain('flex-wrap: nowrap;')
    expect(block).toContain('inline-size: max-content;')
    expect(block).toContain('min-inline-size: 100%;')
  })

  it('keeps room round the links for the fill, and the margins of the row take it back', () => {
    expect(block).toContain('--hf-navigation-row-start: calc(5px + var(--hf-space-s));')
    expect(block).toContain('padding: 5px var(--hf-navigation-row-end) 5px var(--hf-navigation-row-start);')
    expect(block).toContain(
      'margin: -5px calc(-1 * var(--hf-navigation-row-end)) -5px calc(-1 * var(--hf-navigation-row-start));',
    )
  })

  it('keeps the fixed fade of a browser without scroll animations behind the last link', () => {
    expect(block).toMatch(
      /@supports not \(animation-timeline: scroll\(\)\) \{\s*--hf-shortcuts-fade-end: calc\(var\(--hf-navigation-row-end\) - var\(--hf-navigation-row-start\)\);/,
    )
  })

  it('takes the box of the row away at 20em, so the links wrap as in any menu', () => {
    expect(css).toMatch(/@media \(width <= 20em\) \{\s*:is\([^)]*\) > \.hf-page-shortcuts-row \{\s*display: contents;/)
  })
})

describe('the main menu that can reveal items in navigation.css', () => {
  it('shows a menu without the row, the restricted items and the bar after it, without data-hf-reveal', () => {
    expect(css).toMatch(
      /:root:not\(\[data-hf-reveal\]\) \.hf-navigation-reveals \{\s*> \.hf-page-shortcuts-row \{\s*display: contents;\s*\}\s*> \.hf-page-shortcuts-row ~ \*,\s*\.hf-navigation-list > li\.hf-navigation-restricted \{\s*display: none;/,
    )
  })

  it('drops the bar inside the item with it, so there is one bar', () => {
    expect(css).toMatch(
      /:root\[data-hf-reveal\] \.hf-navigation-reveals \.hf-navigation-list > li > div \{\s*display: none;/,
    )
  })
})

describe('the fills of the links of the main menu (#2893)', () => {
  const narrow = rule('.hf-navigation-header').match(/@media \(width < 30rem\) \{([^{}]*)\}/)?.[1] ?? ''

  it('are on each side no wider than half the least room between two links on a phone', () => {
    expect(narrow).toContain('--hf-navigation-link-inset: var(--hf-space-xs);')
    expect(narrow).toContain('column-gap: var(--hf-space-s);')
    expect(rule('.hf-navigation-link')).toContain(
      'margin-inline: calc(-1 * var(--hf-navigation-link-inset, var(--hf-space-s)));',
    )
    expect(rule('.hf-navigation-link')).toContain('padding-inline: var(--hf-navigation-link-inset, var(--hf-space-s));')
  })
})
