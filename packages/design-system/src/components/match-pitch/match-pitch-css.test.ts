import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const read = (file: string) => readFileSync(join(import.meta.dirname, file), 'utf8').replaceAll(/\/\*.*?\*\//gsu, '')
const pitch = read('match-pitch.css')
const player = read('pitch-player.css')
// The rules of the screen. The copies for Firefox on paper stand after them, in hf.print, and
// print-firefox-match.test.ts holds those.
const screen = pitch.slice(0, pitch.indexOf('@layer hf.print'))

describe('match-pitch.css', () => {
  it('has a grass mat with ten stripes, upright and lying down', () => {
    // Two colours of 10% each repeat five times: ten stripes.
    expect(pitch).toMatch(
      /repeating-linear-gradient\(\s*to bottom,\s*var\(--hf-colour-background-pitch\) 0 10%,\s*var\(--hf-colour-background-pitch-stripe\) 10% 20%\s*\)/u,
    )
    expect(pitch).toMatch(
      /repeating-linear-gradient\(\s*to right,\s*var\(--hf-colour-background-pitch\) 0 10%,\s*var\(--hf-colour-background-pitch-stripe\) 10% 20%\s*\)/u,
    )
  })

  it('has the halfway line, the centre circle, the penalty areas and the goal areas', () => {
    for (const line of ['half', 'circle', 'penalty-area', 'goal-area']) {
      expect(pitch).toContain(`.hf-match-pitch-line-${line}`)
    }
  })

  it('lies down from 40 rem, and hides no name on any pitch', () => {
    expect(pitch).toMatch(/@container hf-match-pitch \(min-width: 40rem\)/u)
    expect(pitch).not.toMatch(/\.hf-pitch-player-(name|surname)[^{]*\{[^}]*(display: none|visibility)/u)
    expect(pitch).not.toContain('hf-match-pitch-note-crowded')
  })

  it('makes each team a grid whose tracks and places come from the component, upright and lying down', () => {
    expect(pitch).toMatch(
      /\.hf-match-pitch-team \{[^}]*display: grid[^}]*grid-template-rows: var\(--hf-pitch-portrait-rows\)/u,
    )
    expect(pitch).toMatch(/grid-row: var\(--hf-pitch-portrait-row\)/u)
    expect(pitch).toMatch(/grid-template-rows: var\(--hf-pitch-landscape-rows\)/u)
    expect(pitch).toMatch(/grid-row: var\(--hf-pitch-landscape-row\)/u)
    // No player is placed on top of the pitch: a long name makes its track higher.
    expect(pitch).not.toMatch(/\.hf-match-pitch-team[^{]*\{[^}]*position: absolute/u)
  })

  it('leaves the height of the field to the grids of the teams', () => {
    // A fixed ratio would cut off a name that needs more height.
    expect(pitch).not.toContain('aspect-ratio: 5 / 11')
    expect(pitch).not.toMatch(
      /\.hf-match-pitch-(?:field|field-half|crowded) \{[^}]*(?:aspect-ratio|(?<![\w-])block-size)/u,
    )
  })

  it('gives each lying pitch the height of its ratio: 16 to 9, crowded 3 to 2, and the halves', () => {
    expect(pitch).toMatch(/\.hf-match-pitch-field \{[^}]*--hf-pitch-landscape-height: 56\.25cqw/u)
    expect(pitch).toMatch(/\.hf-match-pitch-crowded \{\s*--hf-pitch-landscape-height: 66\.667cqw/u)
    expect(pitch).toMatch(/\.hf-match-pitch-field-half \{\s*--hf-pitch-landscape-height: 112\.5cqw/u)
    expect(pitch).toMatch(
      /\.hf-match-pitch-field-half\.hf-match-pitch-crowded \{\s*--hf-pitch-landscape-height: 133\.333cqw/u,
    )
  })

  it('puts the halfway line of an upright whole pitch between the grids of the two teams', () => {
    expect(pitch).toMatch(/@container hf-match-pitch not \(min-width: 40rem\)/u)
    expect(pitch).toMatch(
      /> \.hf-match-pitch-team-ours,\s*> \.hf-match-pitch-line-half,\s*> \.hf-match-pitch-line-circle \{\s*grid-row: 2/u,
    )
    // Their attack may reach over the line, into the room above the discs of ours.
    expect(pitch).toMatch(/margin-block-end: calc\(var\(--hf-pitch-dot\) \/ 2 - var\(--hf-pitch-halfway-room\)\)/u)
  })

  it('cuts a pitch with one team on it in half, at the scale of the whole pitch', () => {
    // Twice the size of the pitch, with the right half in view: the stripes of the whole pitch.
    expect(pitch).toMatch(/\.hf-match-pitch-field-half \{\s*background-size: 100% 200%/u)
    expect(pitch).toMatch(/background-size: 200% 100%;\s*inline-size: 50%/u)
  })

  it('squares the two corners of a half on the halfway line, upright and lying down', () => {
    // Upright, ours has the halfway line at the top and theirs at the bottom.
    expect(pitch).toMatch(/\.hf-match-pitch-field-ours \{[^}]*border-radius: 0 0 0\.5rem 0\.5rem/u)
    expect(pitch).toMatch(/\.hf-match-pitch-field-theirs \{[^}]*border-radius: 0\.5rem 0\.5rem 0 0/u)
    // Lying down, ours has it on the right and theirs on the left.
    expect(pitch).toMatch(/\.hf-match-pitch-field-ours \{[^}]*border-radius: 0\.5rem 0 0 0\.5rem/u)
    expect(pitch).toMatch(/\.hf-match-pitch-field-theirs \{[^}]*border-radius: 0 0\.5rem 0\.5rem 0/u)
    // The whole pitch keeps its four rounded corners.
    expect(pitch).toMatch(/\.hf-match-pitch-field \{[^}]*border-radius: 0\.5rem;/u)
  })

  it('draws the centre circle on the edge of a half, and only the goal at the end of it', () => {
    expect(pitch).toMatch(/\.hf-match-pitch-field-ours \.hf-match-pitch-line-circle \{\s*inset-block-start: -15cqw/u)
    expect(pitch).toMatch(
      /\.hf-match-pitch-field-ours \.hf-match-pitch-line-first,\s*\.hf-match-pitch-field-theirs \.hf-match-pitch-line-second \{\s*display: none/u,
    )
  })

  it('keeps the discs of a lying pitch at 40 pixels: the larger ones are for an upright pitch', () => {
    expect(screen).toMatch(
      /@container hf-match-pitch not \(max-width: 18rem\) \{\s*@container hf-match-pitch not \(min-width: 40rem\) \{\s*\.hf-match-pitch \.hf-match-pitch-field \{\s*--hf-pitch-dot: 3rem;/u,
    )
  })

  it('gives a name on a lying pitch a box of at most 4.75 rem, with hardly any room beside it', () => {
    expect(screen).toContain('--hf-pitch-name-box: min(4.75rem, var(--hf-pitch-landscape-share));')
    expect(screen).toMatch(
      /\.hf-match-pitch-field \.hf-pitch-player-surname \{\s*font-size: 0\.75em;\s*padding-inline: 0;/u,
    )
  })

  it('puts the pitch as far under the heading of a card as the heading is under its top', () => {
    expect(screen).toMatch(
      /\.hf-card \.hf-match-pitch > \.hf-match-pitch-header:has\(\+ \.hf-match-pitch-field, \+ \.hf-match-pitch-one\) \{\s*margin-block-end: calc\(var\(--hf-card-padding-block\) - var\(--hf-space-s\)\);/u,
    )
  })

  it('gives the legend room above it and between its lines, also round the ring of its disc', () => {
    expect(screen).toMatch(/\.hf-match-pitch-legend \{[^}]*gap: var\(--hf-space-s\) var\(--hf-space-m\);/u)
    expect(screen).toMatch(/\.hf-match-pitch-legend \{[^}]*margin-block-start: var\(--hf-space-s\);/u)
    expect(screen).toMatch(/\.hf-match-pitch-legend-disc \{[^}]*margin-block: 4px;/u)
  })

  it('runs a lying pitch in a card to its edges, on the screen only', () => {
    const bleed = screen.match(/@media screen \{[\s\S]*?\.hf-card \.hf-match-pitch \.hf-match-pitch-field \{[^}]*\}/u)

    expect(bleed?.[0]).toMatch(/@container hf-match-pitch \(min-width: 40rem\)/u)
    expect(bleed?.[0]).toMatch(
      /border-inline-width: 0;\s*border-radius: 0;\s*margin-inline: calc\(-1 \* var\(--hf-card-padding-inline\)\);/u,
    )
  })

  it('has larger discs and numbers on a wide screen, decided by the window as the columns of a page', () => {
    const wide = screen.match(/@media \(width >= 52rem\) and \(height >= 32rem\) \{[\s\S]*/u)?.[0]
    const page = read('../page/page.css')

    expect(page).toContain('@media (width >= 52rem) and (height >= 32rem)')
    // A very narrow pitch keeps its small disc, or the players would stick out of it.
    expect(wide).toMatch(/^[^{]*\{\s*@container hf-match-pitch not \(max-width: 18rem\) \{/u)
    expect(wide).toMatch(/\.hf-match-pitch \.hf-match-pitch-field \{\s*--hf-pitch-dot: 3rem;/u)
    expect(wide).toMatch(
      /\.hf-match-pitch \.hf-match-pitch-field:not\(\.hf-match-pitch-crowded\) \.hf-pitch-player-number \{\s*font-size: var\(--hf-body-font-size\);/u,
    )
    // After the rule for every field, so it wins: a crowded one has a disc of 40 pixels.
    expect(wide).toMatch(
      /\.hf-match-pitch-field \{[^}]*\}\s*\.hf-match-pitch \.hf-match-pitch-crowded \{\s*--hf-pitch-dot: 2\.5rem;/u,
    )
    // Six or more in a row is crowded too, so this comes later and wins: 32 pixels.
    expect(wide).toMatch(
      /\.hf-match-pitch-crowded \{[^}]*\}\s*\.hf-match-pitch \.hf-match-pitch-packed \{\s*--hf-pitch-dot: 2rem;/u,
    )
    // Nothing else changes there: the names, the marks and the ring are as on a phone.
    expect(wide?.match(/[\w-]+(?=: [^;{}]+;)/gu)).toEqual([
      '--hf-pitch-dot',
      '--hf-pitch-dot',
      '--hf-pitch-dot',
      'font-size',
    ])
  })

  it('breaks the rows into lines of two below 12 rem, or below 15 rem with five in a row', () => {
    const rules = [
      ...pitch.matchAll(/@container hf-match-pitch-field not \(min-width: ([\d.]+)rem\) \{\s*([^{]+?) \{/gu),
    ]

    expect(rules.map(([, width, selector]) => [width, selector?.trim()])).toEqual([
      ['12', '.hf-match-pitch .hf-match-pitch-field:not(.hf-match-pitch-five)'],
      ['15', '.hf-match-pitch .hf-match-pitch-field.hf-match-pitch-five'],
    ])
  })

  it('places each player of a broken row in the columns and line the layout gives, and not by its width', () => {
    const broken = pitch.match(/@container hf-match-pitch-field not \(min-width: 12rem\) \{[\s\S]*?\n {2}\}/u)?.[0]

    expect(broken).toMatch(/grid-template-columns: repeat\(4, minmax\(0, 1fr\)\);\s*grid-template-rows: none;/u)
    expect(broken).toMatch(/grid-column: var\(--hf-pitch-narrow-column\);\s*grid-row: var\(--hf-pitch-narrow-row\);/u)
    // More room after the last line of a row than between two lines of it.
    expect(broken).toMatch(
      /padding-block-end: calc\(\s*var\(--hf-space-xs\) \+ 0\.125rem \+ var\(--hf-pitch-narrow-row-end\) \* var\(--hf-space-m\)\s*\)/u,
    )
    // Both widths place the players the same way.
    const bodies = [
      ...pitch.matchAll(/@container hf-match-pitch-field not \(min-width: \d+rem\) \{[^{]*\{([\s\S]*?)\n {2}\}/gu),
    ]

    expect(bodies).toHaveLength(2)
    expect(bodies[1]?.[1]).toBe(bodies[0]?.[1])
  })

  it('shows a short line between two rows only where the rows break', () => {
    const rules = [...pitch.matchAll(/\.hf-match-pitch-divider \{[^}]*\}/gu)].map(([rule]) => rule)

    // Off by itself, and on in the rules for the two widths of a narrow pitch.
    expect(rules).toHaveLength(3)
    expect(rules[0]).toMatch(/display: none;/u)
    expect(rules[1]).toMatch(/border-block-start: 2px solid currentcolor;/u)
    expect(rules[1]).toMatch(/display: block;/u)
    expect(rules[1]).toMatch(/grid-row: var\(--hf-pitch-narrow-row\);/u)
    expect(rules[1]).toMatch(/inline-size: 33\.333%;\s*place-self: end center;/u)
  })

  it('lets the marks stick out less on a pitch that is just wide enough for four in a row', () => {
    expect(pitch).toMatch(
      /@container hf-match-pitch-field \(min-width: 12rem\) and \(max-width: 13rem\) \{\s*\.hf-match-pitch \.hf-match-pitch-field:not\(\.hf-match-pitch-five\) \.hf-pitch-player-disc \{/u,
    )
  })

  it('has nothing that scrolls sideways or sets a minimum width that makes the names hook into each other', () => {
    expect(pitch).not.toMatch(/min-inline-size|overflow-x|scroll/u)
  })
})

describe('the size of an upright disc and name', () => {
  it('grows with the width of the pitch from 25 rem, without a step, and less in a crowded formation', () => {
    expect(screen).toContain('--hf-pitch-dot-grown: clamp(2.25rem, 2.25rem + (100cqw - 25rem) * 0.1, 3rem);')
    expect(screen).toContain('--hf-pitch-dot-grown: clamp(2rem, 2rem + (100cqw - 25rem) * 0.07, 2.5rem);')
    expect(screen).toContain('--hf-pitch-name-font-size: clamp(0.75rem, 0.75rem + (100cqw - 25rem) * 0.015, 0.875rem);')
    expect(screen).toMatch(/\.hf-match-pitch-packed \{\s*--hf-pitch-dot-grown: 2rem;/u)
  })

  it('sizes the name and the number on the pitch of a match only, not on the pitch of a season', () => {
    for (const part of ['surname', 'number']) {
      expect(screen).toMatch(
        new RegExp(
          `:where\\(\\.hf-match-pitch\\) \\.hf-match-pitch-field \\.hf-pitch-player-${part} \\{\\s*font-size: var\\(`,
          'u',
        ),
      )
      expect(screen).not.toMatch(
        new RegExp(`^ {2}\\.hf-match-pitch-field \\.hf-pitch-player-${part} \\{\\s*font-size: var`, 'mu'),
      )
    }
  })

  it('is worked out on the field, so that cqw there is the width of the pitch', () => {
    expect(screen).toMatch(/@property --hf-pitch-dot-grown \{[^}]*syntax: '<length>';/u)
    expect(screen).toMatch(/@property --hf-pitch-name-font-size \{[^}]*syntax: '<length>';/u)
  })
})

describe('pitch-player.css', () => {
  it('has no line "eruit" under the name: the red arrow is the mark', () => {
    expect(player).not.toContain('hf-pitch-player-off')
    expect(pitch).not.toContain('hf-pitch-player-off')
  })

  it('underlines only the name of a player who is a link, thicker under the mouse and with the focus', () => {
    const link = player.match(/\.hf-pitch-player-link \{[\s\S]*?\n {2}\}/u)?.[0] ?? ''

    expect(link).toMatch(/color: inherit;/u)
    expect(link).toMatch(/text-decoration: none;/u)
    expect(link).toMatch(/& \.hf-pitch-player-surname \{\s*text-decoration: underline;/u)
    expect(link).toMatch(
      /&:is\(:hover, :focus-visible\) \.hf-pitch-player-surname \{\s*text-decoration-thickness: var\(--hf-link-underline-thickness-hover\);/u,
    )
  })

  it('draws the marks at 1.15 rem', () => {
    expect(player).toMatch(/\.hf-pitch-player-mark \{[^}]*block-size: 1\.15rem;[^}]*inline-size: 1\.15rem;/u)
  })

  it('colours the ring with the colour of a win, on a see-through track, and leaves a gap round the disc', () => {
    expect(player).toMatch(/var\(--hf-colour-outcome-win\) var\(--hf-ring-length/u)
    expect(player).toMatch(/color-mix\(in srgb, var\(--hf-colour-line-graphic-surface\) 35%, transparent\)/u)
    expect(player).toMatch(/inset: calc\(var\(--hf-pitch-ring\) \+ var\(--hf-pitch-gap\)\)/u)
  })

  it('leaves the size of the disc to the pitch: the player only has a fallback for when it stands alone', () => {
    // A property on the player itself would win over the one the pitch sets on the field.
    expect(player).not.toMatch(/--hf-pitch-dot:/u)
    expect(player).toMatch(/block-size: var\(--hf-pitch-dot, 2\.25rem\)/u)
    expect(player).toMatch(/inline-size: var\(--hf-pitch-dot, 2\.25rem\)/u)
    // The pitch sets a fixed size very narrow, lying down and thrice on a wide screen.
    expect(screen.match(/--hf-pitch-dot: [\d.]+rem/gu)).toHaveLength(5)
  })

  it('never cuts off a long name: no clamp, no ellipsis, no hidden overflow', () => {
    const surname = player.match(/\.hf-pitch-player-surname \{[^}]*\}/gu) ?? []

    expect(surname.length).toBeGreaterThan(0)
    expect(surname.join('')).not.toMatch(/line-clamp|ellipsis|overflow: hidden|nowrap|max-block-size/u)
    expect(player).not.toMatch(/line-clamp/u)
    expect(surname.join('')).toMatch(/hyphens: auto[\s\S]*overflow-wrap: anywhere/u)
  })

  it('breaks a name without a hyphen where there is very little room, so it never sticks out', () => {
    expect(player).toMatch(
      /@container hf-pitch-player \(max-width: 3\.25rem\) \{[\s\S]*?\.hf-pitch-player \.hf-pitch-player-surname \{\s*hyphens: manual;\s*padding-inline: 0/u,
    )
    // The name stands lower there, clear of the marks of the players beside it.
    expect(player).toMatch(
      /@container hf-pitch-player \(max-width: 3\.25rem\) \{\s*\.hf-pitch-player \.hf-pitch-player-drawing \{\s*gap: calc\(var\(--hf-space-xs\) \+ 0\.125rem\)/u,
    )
    expect(pitch).toMatch(/container: hf-pitch-player \/ inline-size/u)
  })

  it('fills a disc with the colour of a club, and not in forced colours', () => {
    expect(player).toMatch(
      /\.hf-pitch-player-disc-theirs\.hf-pitch-player-disc-club \.hf-pitch-player-number \{\s*background-color: var\(--hf-club-colour\);\s*box-shadow: none;/u,
    )
    expect(player).toMatch(
      /forced-colors: active[\s\S]*\.hf-pitch-player-disc-theirs\.hf-pitch-player-disc-club \.hf-pitch-player-number \{\s*background-color: Canvas;/u,
    )
    expect(pitch).toMatch(
      /forced-colors: active[\s\S]*\.hf-match-pitch-swatch \{\s*background-color: Canvas;\s*border: 1px solid CanvasText;/u,
    )
  })

  it('keeps the ring and the disc visible in forced colours', () => {
    const forced = player.slice(player.indexOf('@media (forced-colors: active)'))

    // A gradient and a shadow are dropped there: a mask cuts the arc, and the rim is a border.
    expect(forced).toMatch(/\.hf-pitch-player-ring \{\s*background: GrayText;/u)
    expect(forced).toMatch(
      /\.hf-pitch-player-ring::after \{\s*background-color: Highlight;[^}]*mask: conic-gradient\([^;]*--hf-ring-length/u,
    )
    expect(forced).toMatch(/\.hf-pitch-player-number \{[^}]*border: 1px solid CanvasText;/u)
  })

  it('keeps ours and theirs apart in forced colours, on the pitch and in the legend', () => {
    // Not filled: the browser draws a box behind the number, so a heavier rim marks ours.
    expect(player).toMatch(
      /forced-colors: active[\s\S]*\.hf-pitch-player-disc-ours \.hf-pitch-player-number \{\s*border-width: 3px;/u,
    )
    expect(pitch).toMatch(/forced-colors: active[\s\S]*\.hf-match-pitch-swatch-ours \{\s*border-width: 3px;/u)
    expect(pitch).toMatch(
      /forced-colors: active[\s\S]*\.hf-match-pitch-legend-disc \{\s*background-color: Canvas;\s*border: 3px solid CanvasText;\s*color: CanvasText;\s*outline: 2px solid Highlight;/u,
    )
  })
})

describe('pitch-player.css on paper', () => {
  const screen = player.slice(0, player.indexOf('@layer hf.print'))
  const paper = player.slice(player.indexOf('@layer hf.print'))

  it('draws the ring in SVG, since Safari prints no conic-gradient and Firefox none with a mask', () => {
    expect(paper).toMatch(
      /@media print and \(forced-colors: none\) \{\s*\.hf-pitch-player-ring \{\s*background: none;\s*mask: none;\s*\}\s*\.hf-pitch-player-ring-print \{\s*display: block;/u,
    )
    expect(paper).toMatch(
      /\.hf-pitch-player-ring::after \{\s*background-color: var\(--hf-colour-background-surface\);[^}]*inset: var\(--hf-pitch-ring\);[^}]*position: absolute;/u,
    )
  })

  it('hides the SVG on the screen, and gives it the colours and the width of the ring', () => {
    expect(screen).toMatch(/\.hf-pitch-player-ring-print \{[^{}]*display: none;/u)
    expect(screen).toMatch(/circle \{\s*fill: none;\s*stroke-width: var\(--hf-pitch-ring\);/u)
    expect(screen).toMatch(
      /\.hf-pitch-player-ring-print-track \{\s*stroke: var\(--hf-pitch-ring-track, color-mix\(in srgb, var\(--hf-colour-line-graphic-surface\) 35%, transparent\)\);/u,
    )
    expect(screen).toMatch(/\.hf-pitch-player-ring-print-arc \{\s*stroke: var\(--hf-colour-outcome-win\);/u)
    // Firefox draws a transformed SVG in the wrong place after a sheet break.
    expect(screen.match(/\.hf-pitch-player-ring-print \{[^{}]*\{[^{}]*\}[^{}]*\}/u)?.[0]).not.toContain('transform')
  })
})

describe('match-pitch.css on paper', () => {
  it('puts theirs above ours without a container query, after which Firefox lays no paper out', () => {
    expect(pitch).toMatch(
      /@media print \{\s*:where\(\.hf-match-pitch \.hf-match-pitch-field:not\(\.hf-match-pitch-field-half\)\) \{\s*> \.hf-match-pitch-team-theirs \{\s*grid-row: 1;\s*\}\s*> \.hf-match-pitch-team-ours,\s*> \.hf-match-pitch-line-half,\s*> \.hf-match-pitch-line-circle \{\s*grid-row: 2;/u,
    )
  })

  it('takes those places back on a wide pitch, where the teams stand side by side', () => {
    expect(pitch).toMatch(/\.hf-match-pitch-line-half,\s*\.hf-match-pitch-line-circle \{\s*grid-row: auto;\s*\}/u)
    // Their attack is players too, so this also takes back its margin of paper.
    expect(screen).toMatch(/\.hf-match-pitch-team > \.hf-pitch-player \{[^{}]*margin-block-end: 0;/u)
  })

  it('right-aligns the shirt numbers of a listed team in a column of 2 rem, as wide as on the bench', () => {
    expect(pitch).toMatch(
      /\.hf-match-pitch-roster-line > \.hf-player-name-number \{\s*inline-size: 2rem;\s*text-align: end;/u,
    )
  })
})
