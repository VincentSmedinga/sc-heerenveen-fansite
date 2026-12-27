import { render } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { contrast, role } from '../../tokens/colourRoles'
import { tableColumns } from '../table-columns'
import { MatchIcon, type MatchIconName, matchIconNames } from './MatchIcon'

// The CSS is read as text: jsdom doesn't apply rules in a cascade layer.
const read = (file: string) =>
  readFileSync(join(import.meta.dirname, file), 'utf8').replaceAll(/\/\*[\s\S]*?\*\//gu, '')
const css = read('match-icon.css')

const draw = (element: React.ReactElement) => render(element).container.querySelector('svg')

// The classes and the ids of the clips and masks are left out, so only the shapes count.
const shapes = (name: MatchIconName) =>
  draw(<MatchIcon name={name} />)?.innerHTML.replaceAll(/(class|id|clip-path|mask)="[^"]*"/gu, '')

describe('MatchIcon', () => {
  it.each(matchIconNames)('draws %s as shapes only, hidden from assistive technology', (name) => {
    const icon = draw(<MatchIcon name={name} />)

    expect(icon?.getAttribute('aria-hidden')).toBe('true')
    expect(icon?.getAttribute('aria-label')).toBeNull()
    expect(icon?.getAttribute('role')).toBeNull()
    expect(icon?.getAttribute('focusable')).toBe('false')
    expect(icon?.getAttribute('viewBox')).toBe('0 0 16 16')
    expect(icon?.querySelectorAll('circle, path, rect, ellipse').length).toBeGreaterThan(0)
    expect(icon?.outerHTML).not.toMatch(/(href|src)=|https?:|style="[^"]*url\(|url\((?!#)/u)
  })

  it('has a size of its own, so it is not as wide as the page without the style sheet', () => {
    const icon = draw(<MatchIcon name="goal" />)

    expect(icon?.getAttribute('width')).toBe('1em')
    expect(icon?.getAttribute('height')).toBe('1em')
  })

  it('gives every icon a shape of its own, but one to both cards', () => {
    const others = matchIconNames.filter((name) => name !== 'redCard')

    expect(new Set(others.map(shapes)).size).toBe(others.length)
    expect(shapes('redCard')).toBe(shapes('yellowCard'))
  })

  it('gives every column of tableColumns a drawing of its own', () => {
    const drawings = Object.values(tableColumns).map(({ icon }) =>
      draw(<MatchIcon name={icon} />)?.innerHTML.replaceAll(/id="[^"]*"|url\(#[^)]*\)/gu, ''),
    )

    expect(new Set(drawings).size).toBe(Object.keys(tableColumns).length)
  })

  it('names the icon with a label, as an image', () => {
    const icon = draw(<MatchIcon label="Rode kaart" name="redCard" />)

    expect(icon?.getAttribute('role')).toBe('img')
    expect(icon?.getAttribute('aria-label')).toBe('Rode kaart')
    expect(icon?.getAttribute('aria-hidden')).toBeNull()
  })

  it('has the size next to text by default and the large one on request, in em', () => {
    expect(draw(<MatchIcon name="goal" />)?.getAttribute('class')).toBe('hf-match-icon')
    expect(draw(<MatchIcon name="goal" size="text" />)?.getAttribute('class')).toBe('hf-match-icon')
    expect(draw(<MatchIcon name="goal" size="large" />)?.getAttribute('class')).toBe(
      'hf-match-icon hf-match-icon-large',
    )
    expect(css).toMatch(/\.hf-match-icon \{[^}]*--hf-match-icon-size: 1;/u)
    expect(css).toMatch(/\.hf-match-icon \{[^}]*block-size: calc\(var\(--hf-match-icon-size\) \* 1em\);/u)
    expect(css).toMatch(/\.hf-match-icon \{[^}]*inline-size: calc\(var\(--hf-match-icon-size\) \* 1em\);/u)
    expect(css).toMatch(/\.hf-match-icon-large \{\s*--hf-match-icon-size: 1\.375;/u)
  })

  it('turns every icon 8 degrees clockwise', () => {
    expect(css).toMatch(/\.hf-match-icon \{[^}]*transform: rotate\(8deg\);/u)
  })

  it('draws the goal and the own goal with the football of the design system', () => {
    const football = (name: 'goal' | 'ownGoal') =>
      [...(draw(<MatchIcon name={name} />)?.querySelectorAll('[class^="hf-football"]') ?? [])].map(
        (part) => part.getAttribute('d') ?? part.tagName,
      )

    expect(football('goal')).toHaveLength(4)
    expect(football('ownGoal')).toEqual(football('goal'))
  })

  it('gives the own goal the colour of a loss and an arrow back, unlike the goal', () => {
    const own = draw(<MatchIcon name="ownGoal" />)
    const goal = draw(<MatchIcon name="goal" />)

    expect(own?.querySelector('.hf-match-icon-ball')?.getAttribute('class')).toContain('hf-match-icon-own')
    expect(goal?.querySelector('.hf-match-icon-ball')?.getAttribute('class')).toBe('hf-match-icon-ball')
    expect(own?.querySelector('.hf-match-icon-turn')).toBeTruthy()
    expect(own?.querySelector('.hf-match-icon-turn-head')).toBeTruthy()
    expect(goal?.querySelector('[class^="hf-match-icon-turn"]')).toBeNull()
    // Cut away from the ball, so the arrow stands free of it.
    expect(own?.querySelector('mask')).toBeTruthy()
    expect(css).toMatch(/\.hf-match-icon-turn \{[^}]*stroke: var\(--hf-colour-outcome-loss\)/u)
    expect(css).toMatch(/\.hf-match-icon-own \{\s*--hf-football-colour: var\(--hf-colour-outcome-loss\)/u)
  })

  it('draws the total of the goals and the assists as the boot with a small ball above its toe', () => {
    const icon = draw(<MatchIcon name="goalInvolvement" />)
    const boot = draw(<MatchIcon name="assists" />)

    // The whole boot of the assists, cut away round the ball, which has no seams.
    expect(icon?.querySelector('mask circle')?.getAttribute('r')).toBe('5.5')
    expect(icon?.querySelector('.hf-match-icon-boot')?.getAttribute('d')).toBe(
      boot?.querySelector('.hf-match-icon-boot')?.getAttribute('d'),
    )
    expect(icon?.querySelectorAll('.hf-match-icon-ball .hf-football-rim')).toHaveLength(1)
    expect(icon?.querySelector('.hf-football-seams')).toBeNull()
  })

  it('draws the minutes per goal as the clock with a small ball cut in at the bottom right', () => {
    const icon = draw(<MatchIcon name="minutesPerGoal" />)
    const clock = icon?.querySelector('mask + g')

    expect(icon?.querySelector('mask circle')?.getAttribute('r')).toBe('5.5')
    expect(icon?.querySelector('mask circle')?.getAttribute('cx')).toBe('11.8')
    expect(icon?.querySelector('mask circle')?.getAttribute('cy')).toBe('11.8')
    // The clock has a crown, a face and one hand; the hand stays clear of the ball.
    expect(clock?.querySelectorAll('.hf-match-icon-line')).toHaveLength(3)
    expect(icon?.querySelectorAll('.hf-match-icon-ball .hf-football-rim')).toHaveLength(1)
    expect(icon?.querySelector('.hf-football-seams')).toBeNull()
  })

  it('draws the share of the playing time as the clock without a hand and a share filled in', () => {
    const icon = draw(<MatchIcon name="playingTimeShare" />)

    expect(icon?.querySelectorAll('.hf-match-icon-line')).toHaveLength(2)
    expect(icon?.querySelectorAll('.hf-match-icon-fill')).toHaveLength(1)
  })

  it('draws the whole matches as 90 in a ring, with strokes and not text', () => {
    const icon = draw(<MatchIcon name="wholeMatches" />)

    expect(icon?.querySelector('text')).toBeNull()
    expect(icon?.querySelector('circle')?.getAttribute('r')).toBe('6.8')
    expect(icon?.querySelectorAll('.hf-match-icon-digits .hf-match-icon-line')).toHaveLength(3)
  })

  it('draws the goals of a substitute as the ball of goalsFor with an arrow up in the badge', () => {
    const icon = draw(<MatchIcon name="substituteGoals" />)
    const goals = draw(<MatchIcon name="goalsFor" />)

    expect(icon?.querySelector('.hf-match-icon-win')?.outerHTML).toBe(
      goals?.querySelector('.hf-match-icon-win')?.outerHTML,
    )
    expect(icon?.querySelector('.hf-match-icon-sign')?.getAttribute('d')).toBe('M11.4 13.8V9.1M9.4 11l2-2 2 2')
    expect(goals?.querySelector('.hf-match-icon-sign')?.getAttribute('d')).not.toBe(
      icon?.querySelector('.hf-match-icon-sign')?.getAttribute('d'),
    )
  })

  it('gives every ball a clip of its own, so two balls in a table do not share one', () => {
    const { container } = render(
      <>
        <MatchIcon name="goal" />
        <MatchIcon name="conceded" />
        <MatchIcon name="hattricks" />
        <MatchIcon name="goal" />
        <MatchIcon name="ownGoal" />
      </>,
    )
    const ids = [...container.querySelectorAll('clipPath')].map((clip) => clip.id)

    expect(ids).toHaveLength(7)
    expect(new Set(ids).size).toBe(7)
    for (const id of ids) expect(container.querySelectorAll(`[clip-path="url(#${id})"]`)).toHaveLength(1)
  })

  it('draws the yellow-red card as a yellow and a red card', () => {
    const rects = [...(draw(<MatchIcon name="yellowRedCard" />)?.querySelectorAll('rect') ?? [])]

    expect(rects.map((rect) => rect.getAttribute('class'))).toEqual([
      'hf-match-icon-card hf-match-icon-yellow',
      'hf-match-icon-card hf-match-icon-red',
    ])
  })

  it('draws the substitution as a green arrow up and a red arrow down, and in and out as one of them', () => {
    const classes = (name: 'in' | 'out' | 'substitution') =>
      [...(draw(<MatchIcon name={name} />)?.querySelectorAll('path') ?? [])].map((path) => path.getAttribute('class'))
    const arrowIn = 'hf-match-icon-arrow hf-match-icon-arrow-in'
    const arrowOut = 'hf-match-icon-arrow hf-match-icon-arrow-out'

    expect(classes('substitution')).toEqual([arrowIn, arrowOut])
    expect(classes('in')).toEqual([arrowIn])
    expect(classes('out')).toEqual([arrowOut])
    expect(css).toMatch(/\.hf-match-icon-arrow \{[^}]*stroke-width: 1\.8;/u)
    expect(css).toMatch(/\.hf-match-icon-arrow-in \{\s*stroke: var\(--hf-colour-outcome-win\)/u)
    expect(css).toMatch(/\.hf-match-icon-arrow-out \{\s*stroke: var\(--hf-colour-outcome-loss\)/u)
  })

  it('draws the badges in the colours of the result, with a sign that repeats the colour', () => {
    const badge = (name: (typeof matchIconNames)[number]) =>
      draw(<MatchIcon name={name} />)
        ?.querySelector('.hf-match-icon-badge')
        ?.getAttribute('class')

    expect(badge('won')).toContain('hf-match-icon-win')
    expect(badge('lost')).toContain('hf-match-icon-loss')
    expect(badge('drawn')).toContain('hf-match-icon-draw')
    expect(badge('goal')).toBeUndefined()
    expect(badge('goalsFor')).toContain('hf-match-icon-win')
    expect(badge('conceded')).toContain('hf-match-icon-loss')
    expect(badge('goalDifference')).toContain('hf-match-icon-draw')
    expect(css).toMatch(/\.hf-match-icon-win \{\s*fill: var\(--hf-colour-outcome-win\)/u)
    expect(css).toMatch(/\.hf-match-icon-loss \{\s*fill: var\(--hf-colour-outcome-loss\)/u)
    expect(css).toMatch(/\.hf-match-icon-draw \{\s*fill: var\(--hf-colour-outcome-draw\)/u)
    expect(draw(<MatchIcon name="won" />)?.querySelector('.hf-match-icon-sign')).toBeTruthy()
  })

  it('draws a match at home as a house and a match away as a bus, in the colour of a heading', () => {
    const home = draw(<MatchIcon name="home" />)
    const away = draw(<MatchIcon name="away" />)
    const paths = (icon: null | SVGSVGElement) =>
      [...(icon?.querySelectorAll('path') ?? [])].map((path) => path.getAttribute('d'))

    expect(paths(home)).toEqual(['M1.5 7.8L8 2.1l6.5 5.7M3.4 6.4v7.5h9.2V6.4M6.5 13.9V9.7h3v4.2'])
    expect(paths(away)).toEqual(['M3 8h10M6.3 3.8h3.4M1.4 5v2.6M14.6 5v2.6', 'M5 12.8v1.7M11 12.8v1.7'])
    expect(['x', 'y', 'width', 'height', 'rx'].map((name) => away?.querySelector('rect')?.getAttribute(name))).toEqual([
      '3',
      '1.6',
      '10',
      '11',
      '2.2',
    ])
    expect([...(away?.querySelectorAll('circle') ?? [])].map((light) => light.getAttribute('cx'))).toEqual([
      '5.6',
      '10.4',
    ])
    // Every part is a line or a fill in the colour of a heading; only the wheels are thicker.
    for (const shape of [...(home?.children ?? []), ...(away?.children ?? [])]) {
      expect(shape.getAttribute('class')).toMatch(/hf-match-icon-(line|fill)/u)
    }
    expect(away?.querySelectorAll('.hf-match-icon-wheel')).toHaveLength(1)
    expect(css).toMatch(/\.hf-match-icon-wheel \{\s*stroke-width: 1\.8;/u)
    // The wider line of the wheels has to come after the width of every line.
    expect(css.indexOf('.hf-match-icon-wheel')).toBeGreaterThan(css.indexOf('.hf-match-icon-line {'))
  })

  it('draws the shirt, the boot and the cards with a rim in the colour of the text and fills from tokens', () => {
    expect(css).toMatch(/\.hf-match-icon-rim,\s*\.hf-match-icon-card \{\s*stroke: var\(--hf-colour-text-default\)/u)
    expect(css).toMatch(/\.hf-match-icon-shirt \{\s*fill: var\(--hf-colour-icon-shirt\)/u)
    expect(css).toMatch(/\.hf-match-icon-number \{[^}]*stroke: var\(--hf-colour-icon-shirt-number\)/u)
    expect(css).toMatch(/\.hf-match-icon-boot \{\s*fill: var\(--hf-colour-icon-boot\)/u)
    expect(css).toMatch(/\.hf-match-icon-yellow \{\s*fill: var\(--hf-colour-card-yellow\)/u)
    expect(css).toMatch(/\.hf-match-icon-red \{\s*fill: var\(--hf-colour-card-red\)/u)
  })

  it('uses the colours of the system in forced colours, but keeps the yellow and the red of the cards', () => {
    const forced = css.slice(css.indexOf('@media (forced-colors: active)'))

    expect(forced).toMatch(/\.hf-match-icon,\s*\.hf-match-icon-ball \{\s*--hf-football-colour: CanvasText;/u)
    expect(forced).toMatch(/\.hf-match-icon-win,[^{]*\{\s*fill: CanvasText;/u)
    expect(forced).toMatch(/\.hf-match-icon-shirt,[^{]*\{\s*fill: Canvas;/u)
    expect(forced).toMatch(/\.hf-match-icon-number,[^{]*\{\s*stroke: CanvasText;/u)
    expect(forced).toMatch(/\.hf-match-icon-card,[^{]*\{\s*stroke: CanvasText;/u)
    expect(forced).toMatch(/\.hf-match-icon-arrow-out \{\s*stroke: CanvasText;/u)
    expect(forced).toMatch(/\.hf-match-icon-sign \{\s*stroke: Canvas;/u)
    // The arrow of an own goal: its line and its point, in the lists of the strokes and fills.
    expect(forced).toMatch(/\.hf-match-icon-turn-head \{\s*fill: CanvasText;/u)
    expect(forced).toMatch(/\.hf-match-icon-turn,[^{]*\{\s*stroke: CanvasText;/u)
    expect(forced).not.toMatch(/\.hf-match-icon-(yellow|red)\b/u)
  })
})

describe('the shirt and the overlays', () => {
  it('draws the shirt plain with a rim and an 11 of two painted strokes, not text', () => {
    const shirt = draw(<MatchIcon name="started" />)
    const [body, number] = [...(shirt?.children ?? [])]

    expect(shirt?.children).toHaveLength(2)
    expect(body?.getAttribute('class')).toBe('hf-match-icon-shirt hf-match-icon-rim')
    expect(number?.getAttribute('class')).toBe('hf-match-icon-number')
    expect(number?.getAttribute('d')).toBe('M5.8 8L6.7 7.2V11.4M8.5 8L9.4 7.2V11.4')
    expect(shirt?.querySelector('text, mask, clipPath')).toBeNull()
    expect(css).toMatch(
      /\.hf-match-icon-number \{[^}]*stroke-linecap: round;\s*stroke-linejoin: round;\s*stroke-width: 1\.15;/u,
    )
  })

  it('cuts the drawing away round a badge and the small pitch instead of drawing a border', () => {
    for (const name of ['won', 'drawn', 'lost', 'goalDifference', 'conceded', 'pointsPerMatch'] as const) {
      expect(draw(<MatchIcon name={name} />)?.querySelector('mask')).toBeTruthy()
    }
    expect(css).not.toMatch(/\.hf-match-icon-(badge|halo)\s*\{/u)
  })

  it('draws every line with the width of the pitch', () => {
    expect(css).toMatch(/\.hf-match-icon-line \{[^}]*stroke-width: 1\.2;/u)
    expect(css).toMatch(/\.hf-match-icon-sign \{[^}]*stroke-width: 1\.4;/u)
    expect(css).not.toMatch(/stroke-width: 1\.[36];|stroke-width: 1\.7;/u)
    expect(css.match(/stroke-width: 1\.15;/gu)).toHaveLength(1)
    // The digits of the 90 in a ring are a little thinner than the ring.
    expect(css.match(/stroke-width: 1\.1;/gu)).toHaveLength(1)
  })
})

describe('the legend', () => {
  it('balances its lines, so a legend that wraps is not five items and then one', () => {
    expect(read('../table-columns.css')).toMatch(/\.hf-table-legend \{\s*display: block;[^}]*text-wrap: balance;/u)
  })
})

describe('the colours of the icons', () => {
  const surfaces = ['surface', 'page', 'surface-strong', 'surface-soft', 'surface-warm'].map((name) =>
    role(`background-${name}`),
  )
  const rim = role('text-default')
  const tokens = readFileSync(join(import.meta.dirname, '../../tokens/colour.css'), 'utf8')

  it.each(['light', 'dark'] as const)('has a rim that reaches 3:1 on every surface in %s', (theme) => {
    for (const surface of surfaces) {
      expect(contrast(rim[theme], surface[theme])).toBeGreaterThanOrEqual(3)
    }
  })

  it.each(['light', 'dark'] as const)('has badges that reach 3:1 on every surface in %s, so they are seen', (theme) => {
    for (const name of ['outcome-win', 'outcome-loss', 'outcome-draw']) {
      for (const surface of surfaces) {
        expect(contrast(role(name)[theme], surface[theme])).toBeGreaterThanOrEqual(3)
      }
    }
  })

  it('has a white shirt and a darkest number in both themes, and the grey of the boot lighter in dark', () => {
    expect(tokens).toMatch(
      /--hf-colour-icon-shirt: light-dark\(var\(--hf-colour-white\), var\(--hf-colour-blue-100\)\)/u,
    )
    expect(tokens).toMatch(
      /--hf-colour-icon-shirt-number: light-dark\(var\(--hf-colour-grey-900\), var\(--hf-colour-blue-950\)\)/u,
    )
    expect(tokens).toMatch(
      /--hf-colour-icon-boot: light-dark\(var\(--hf-colour-grey-400\), var\(--hf-colour-grey-300\)\)/u,
    )
    expect(tokens).toMatch(/ {6}--hf-colour-icon-shirt: var\(--hf-colour-blue-100\);/u)
    expect(tokens).toMatch(/ {6}--hf-colour-icon-shirt-number: var\(--hf-colour-blue-950\);/u)
    expect(tokens).toMatch(/ {6}--hf-colour-icon-boot: var\(--hf-colour-grey-400\);/u)
    expect(tokens).not.toMatch(/--hf-colour-icon-(stripe|pompebled)/u)
  })

  it.each(['light', 'dark'] as const)('has an 11 that stands out on the shirt in %s', (theme) => {
    expect(contrast(role('icon-shirt-number')[theme], role('icon-shirt')[theme])).toBeGreaterThanOrEqual(15)
  })

  it.each(['light', 'dark'] as const)('has the house and the bus 3:1 on every surface in %s', (theme) => {
    for (const surface of surfaces) {
      expect(contrast(role('text-heading')[theme], surface[theme])).toBeGreaterThanOrEqual(3)
    }
  })
})

describe('the colours of the cards', () => {
  const surfaces = ['surface', 'page', 'surface-strong', 'surface-soft', 'surface-warm'].map((name) =>
    role(`background-${name}`),
  )
  const rim = role('text-default')

  it.each(['light', 'dark'] as const)('has a rim that reaches 3:1 on every surface in %s', (theme) => {
    for (const surface of surfaces) {
      expect(contrast(rim[theme], surface[theme])).toBeGreaterThanOrEqual(3)
    }
  })

  it.each(['light', 'dark'] as const)('has fills that stay apart from each other and from the rim in %s', (theme) => {
    const yellow = role('card-yellow')[theme]
    const red = role('card-red')[theme]

    expect(yellow).not.toBe(red)
    expect(contrast(yellow, rim[theme])).toBeGreaterThanOrEqual(1.2)
    expect(contrast(red, rim[theme])).toBeGreaterThanOrEqual(1.2)
  })

  // The two cards have one shape, so their fills alone must differ without seeing the colour.
  it.each(['light', 'dark'] as const)('has a yellow and a red card that differ 3:1 in %s', (theme) => {
    expect(contrast(role('card-yellow')[theme], role('card-red')[theme])).toBeGreaterThanOrEqual(3)
  })

  it('has a pair for light and one for dark, and a fallback for a browser without light-dark()', () => {
    const tokens = readFileSync(join(import.meta.dirname, '../../tokens/colour.css'), 'utf8')

    expect(tokens).toMatch(
      /--hf-colour-card-yellow: light-dark\(var\(--hf-colour-yellow-400\), var\(--hf-colour-yellow-300\)\)/u,
    )
    expect(tokens).toMatch(
      /--hf-colour-card-red: light-dark\(var\(--hf-colour-red-600\), var\(--hf-colour-red-700\)\)/u,
    )
    expect(tokens).toMatch(/ {6}--hf-colour-card-yellow: var\(--hf-colour-yellow-400\);/u)
    expect(tokens).toMatch(/ {6}--hf-colour-card-red: var\(--hf-colour-red-600\);/u)
  })
})
