import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { contrast, mixOn, role, scale } from '../../tokens/colourRoles'

const read = (file: string) => readFileSync(join(import.meta.dirname, file), 'utf8').replaceAll(/\/\*.*?\*\//gsu, '')
const pitch = read('match-pitch.css')
const player = read('pitch-player.css')
// The rules of the screen. The copies for Firefox on paper stand after them, in hf.print, and
// print-firefox-match.test.ts holds those.
const screen = pitch.slice(0, pitch.indexOf('@layer hf.print'))

describe('match-pitch.css', () => {
  it('has a grass mat with seven stripes on each half, upright and lying down', () => {
    expect(screen).toMatch(
      /repeating-linear-gradient\(\s*var\(--hf-pitch-stripe-turn\),[\s\S]*?0 calc\(100% \/ 7\),[\s\S]*?calc\(100% \/ 7\) calc\(200% \/ 7\)\s*\)/u,
    )
    // Upright the halves are the rows of the field, lying down the columns: the colours swap.
    expect(screen).toMatch(
      /\.hf-match-pitch-field::before,\s*\.hf-match-pitch-field::after \{[^}]*grid-area: 1 \/ 1 \/ 2 \/ -1;/u,
    )
    expect(screen).toMatch(
      /\.hf-match-pitch-field::after \{\s*--hf-pitch-stripe-first: var\(--hf-colour-background-pitch-stripe\);[^}]*grid-area: 2 \/ 1 \/ 3 \/ -1;/u,
    )
    expect(screen).toMatch(/&::after \{\s*grid-area: 1 \/ 2 \/ 2 \/ 3;/u)
    // A half pitch has one run of seven.
    expect(screen).toMatch(/\.hf-match-pitch-field-half::after \{\s*content: none;/u)
  })

  it('draws a closed outline with an edge of grass, in lines as thick as the others', () => {
    expect(screen).toMatch(/--hf-pitch-margin: 8px;/u)
    expect(screen).toMatch(/\.hf-match-pitch-line \{\s*border: 2px solid var\(--hf-colour-line-pitch\);/u)
    expect(screen).toMatch(/\.hf-match-pitch-line-outline \{\s*inset: var\(--hf-pitch-margin\);\s*\}/u)
    expect(screen).toMatch(/\.hf-match-pitch-line-half \{[^}]*inset-inline: var\(--hf-pitch-margin\);/u)
    // No line lies on the edge of the field any more.
    expect(pitch).not.toMatch(/inset[-a-z]*: [^;]*-2px/u)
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

  it('makes each team a list that wraps on an upright pitch, and a grid on one that lies down', () => {
    expect(screen).toMatch(
      /\.hf-match-pitch-team \{[^}]*display: flex;\s*flex-wrap: wrap;[^}]*place-content: flex-start center;/u,
    )
    expect(screen).toMatch(
      /\.hf-match-pitch-team \{\s*display: grid;[^}]*grid-template-rows: var\(--hf-pitch-landscape-rows\)/u,
    )
    expect(pitch).toMatch(/grid-row: var\(--hf-pitch-landscape-row\)/u)
    // No player is placed on top of the pitch: a long name makes its line or track higher.
    expect(pitch).not.toMatch(/\.hf-match-pitch-team[^{]*\{[^}]*position: absolute/u)
  })

  it('gives a team alone in a list two columns that both start with a line', () => {
    expect(screen).toMatch(/&:has\(> :only-child\) \{[\s\S]*?columns: 2;/u)
    expect(screen).toMatch(/> \.hf-match-pitch-roster-line[.\w-]*:first-child \{\s*border-block-start-width: 1px;/u)
  })

  it('gives each player at least the room of his longest word, in a line that can run on', () => {
    const rule = screen.match(/\.hf-match-pitch-team > \.hf-pitch-player \{[^}]*\}/u)?.[0] ?? ''

    expect(rule).toContain('flex: 1 1 0;')
    expect(rule).toContain('max-inline-size: var(--hf-pitch-share);')
    expect(rule).toContain('min-inline-size: min-content;')
    // The height of a line stands in its break, not on each player: its rows stay close.
    expect(rule).not.toContain('min-block-size')
    expect(screen).toMatch(
      /\.hf-match-pitch-break \{\s*block-size: max\(0\.25rem, calc\(var\(--hf-pitch-line-room\) \+ 0\.25rem - var\(--hf-pitch-row\)\)\);/u,
    )
    expect(rule).toContain('order: var(--hf-pitch-order);')
    // A line of the formation ends with a break of the full width.
    expect(screen).toMatch(/\.hf-match-pitch-break \{[^}]*flex: 0 0 100%;/u)
  })

  it('leaves the height of the field to the grids of the teams', () => {
    // A fixed ratio would cut off a name that needs more height.
    expect(pitch).not.toContain('aspect-ratio: 5 / 11')
    expect(pitch).not.toMatch(/\.hf-match-pitch-(?:field|crowded) \{[^}]*(?:aspect-ratio|(?<![\w-])block-size)/u)
    // A half is square, and higher when what is in it needs that: a box as high as the pitch
    // is wide shares the cell of the team (#3082).
    expect(screen).toMatch(
      /\.hf-match-pitch \.hf-match-pitch-field-half \{\s*&::after \{[^}]*block-size: 100cqw;[^}]*grid-area: 1 \/ 1;/u,
    )
    expect(screen).toMatch(/> \.hf-match-pitch-team \{\s*align-content: space-between;\s*grid-area: 1 \/ 1;/u)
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
    expect(pitch).toMatch(
      /--hf-pitch-attack-overlap: calc\(var\(--hf-pitch-dot\) \/ 2 - var\(--hf-pitch-halfway-room\)\);[^}]*margin-block-end: var\(--hf-pitch-attack-overlap\);/u,
    )
  })

  it('lays a pitch with one team on it down as a half as wide as that of a whole one', () => {
    expect(pitch).toMatch(/--hf-pitch-landscape-height: 112\.5cqw;\s*inline-size: 50%/u)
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
    expect(pitch).toMatch(
      /\.hf-match-pitch-field-ours \.hf-match-pitch-line-circle \{\s*clip-path: inset\(calc\(50% - 1px\) 0 0\);\s*inset-block-start: calc\(var\(--hf-pitch-margin\) \+ 1px - 15cqw\)/u,
    )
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
      /\.hf-match-pitch-field \.hf-pitch-player-surname \{\s*font-size: 0\.75em;[^}]*inline-size: auto;[^}]*padding-inline: 0;/u,
    )
  })

  it('never breaks a word of a name on a lying pitch, but for one longer than any name we have or with five rows', () => {
    expect(screen).toMatch(
      /\.hf-match-pitch-field \.hf-pitch-player-surname \{[^}]*hyphens: manual;[^}]*min-inline-size: min-content;\s*overflow-wrap: normal;/u,
    )
    expect(screen).toMatch(
      /\.hf-pitch-player-surname-long,\s*\.hf-match-pitch-field \.hf-match-pitch-five-rows \.hf-pitch-player-surname \{\s*min-inline-size: 0;\s*overflow-wrap: anywhere;/u,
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

  it('shows a short line between two lines of a team only on a narrow pitch', () => {
    const rules = [
      ...pitch.matchAll(/@container hf-match-pitch-field not \(min-width: ([\d.]+)rem\) \{\s*([^{]*tail\)) \{/gu),
    ]

    expect(rules.map(([, width, selector]) => [width, selector?.trim()])).toEqual([
      ['12', '.hf-match-pitch-field:not(.hf-match-pitch-five) .hf-match-pitch-break:not(.hf-match-pitch-tail)'],
      ['15', '.hf-match-pitch-field.hf-match-pitch-five .hf-match-pitch-break:not(.hf-match-pitch-tail)'],
    ])
    expect(
      screen.match(/border-block-start: 2px solid currentcolor;\s*content: '';\s*inline-size: 33\.333%;/gu),
    ).toHaveLength(2)
    // Nothing else on the pitch breaks a line by its width: the names decide.
    expect(pitch).not.toContain('--hf-pitch-narrow')
  })

  it('has nothing that scrolls sideways, and no minimum width but that of a name or a disc', () => {
    expect(pitch).not.toMatch(/overflow-x|scroll/u)
    expect([...screen.matchAll(/min-inline-size: ([^;]+);/gu)].map(([, value]) => value)).toEqual([
      'min-content',
      '0',
      'min-content',
      '0',
    ])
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
    expect(link).toMatch(/& :is\(\.hf-pitch-player-surname, \.hf-pitch-player-word\) \{\s*text-decoration: underline;/u)
    expect(link).toMatch(
      /&:is\(:hover, :focus-visible\) :is\(\.hf-pitch-player-surname, \.hf-pitch-player-word\) \{\s*text-decoration-thickness: var\(--hf-link-underline-thickness-hover\);/u,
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
    expect(surname.join('')).toMatch(/hyphens: auto[\s\S]*overflow-wrap: break-word/u)
  })

  it('makes the box of a word as wide as the word, and no wider than the pitch', () => {
    // As wide as the longest word, so its player is too; a word wider than the pitch breaks.
    for (const part of ['surname', 'word']) {
      expect(player).toMatch(
        new RegExp(`\\.hf-pitch-player-${part} \\{[^}]*inline-size: max-content;[^}]*max-inline-size: 100cqw;`, 'u'),
      )
    }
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
      /@media print \{\s*:where\(\.hf-match-pitch \.hf-match-pitch-field:not\(\.hf-match-pitch-field-half\)\) \{\s*> \.hf-match-pitch-team-ours,\s*> \.hf-match-pitch-line-half,\s*> \.hf-match-pitch-line-circle \{\s*grid-row: 2;[\s\S]*?> \.hf-match-pitch-team-theirs \{[^}]*grid-row: 1;/u,
    )
  })

  it('takes those places back on a wide pitch, where the teams stand side by side', () => {
    expect(pitch).toMatch(/\.hf-match-pitch-line-half,\s*\.hf-match-pitch-line-circle \{\s*grid-row: auto;\s*\}/u)
    // Theirs has a margin on paper, to the halfway line: this takes it back.
    expect(screen).toMatch(/\.hf-match-pitch-team \{\s*display: grid;[^}]*margin: 0;/u)
  })

  it('right-aligns the shirt numbers of a listed team in a column of 2 rem, as wide as on the bench', () => {
    expect(pitch).toMatch(
      /\.hf-match-pitch-roster-line > \.hf-player-name-number \{\s*inline-size: 2rem;\s*text-align: end;/u,
    )
  })
})

describe('the marks on the grass', () => {
  // In light the stripe lies half way between green-200 and green-300, and is the darkest.
  const grounds = {
    dark: [role('background-pitch').dark, mixOn(scale('green-950'), scale('green-900'), 0.5)],
    light: [role('background-pitch').light, mixOn(scale('green-200'), scale('green-300'), 0.5)],
  }

  it.each(['focus-on-pitch', 'badge-beam-gold-on-pitch', 'share-second'])(
    'has %s at 3:1 on the grass and its stripe, in light and in dark',
    (name) => {
      for (const theme of ['light', 'dark'] as const) {
        for (const ground of grounds[theme]) {
          expect(contrast(role(name)[theme], ground), theme).toBeGreaterThanOrEqual(3)
        }
      }
    },
  )

  it('gives the field its darker focus ring and gold rays, and the lightest circle a rim', () => {
    expect(screen).toMatch(/--hf-colour-focus: var\(--hf-colour-focus-on-pitch\);/u)
    expect(screen).toMatch(/--hf-colour-badge-beam-gold: var\(--hf-colour-badge-beam-gold-on-pitch\);/u)
    expect(read('place-pitch.css')).toMatch(
      /\.hf-place-pitch-spot-other \{[^}]*border-color: var\(--hf-colour-share-second\);/u,
    )
  })
})
