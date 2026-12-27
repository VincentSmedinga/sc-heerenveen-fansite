import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { hasShortGoal, ShortGoal, type ShortGoalProps } from './ShortGoal'

const html = (props: Partial<ShortGoalProps>) => renderToStaticMarkup(<ShortGoal home {...props} />)

/** What is on the screen, without the tags. */
const seen = (props: Partial<ShortGoalProps>) =>
  html(props)
    .replace(/<span class="hf-visually-hidden">.*?<\/span>/g, '')
    .replace(/<[^>]*>/g, '')
/** What a screen reader hears, without the tags. */
const heard = (props: Partial<ShortGoalProps>) =>
  html(props)
    .replace(/<span aria-hidden="true">.*(?=<span class="hf-visually-hidden">)/g, '')
    .replace(/<[^>]*>/g, '')

describe('ShortGoal', () => {
  it('says the minute and the score after the goal, and in words for a screen reader', () => {
    const goal = { minute: 59, score: { away: 1, home: 2 } }

    expect(seen(goal)).toBe('59’ 2–1')
    expect(heard(goal)).toBe('Minuut 59, stand 2 tegen 1, voor')
  })

  it('keeps the home club first, and says from the side of sc Heerenveen who is ahead', () => {
    const away = { home: false, score: { away: 0, home: 1 } }

    expect(seen(away)).toBe('1–0')
    expect(heard(away)).toBe('Stand 1 tegen 0, achter')
    expect(heard({ home: false, score: { away: 2, home: 1 } })).toBe('Stand 1 tegen 2, voor')
    expect(heard({ score: { away: 1, home: 1 } })).toBe('Stand 1 tegen 1, gelijk')
  })

  it('has the added time and "str." for a penalty', () => {
    const goal = { minute: 45, penalty: true, stoppageMinutes: 2 }

    expect(seen(goal)).toBe('45+2’ str.')
    expect(heard(goal)).toBe('Minuut 45 plus 2, strafschop')
    expect(html(goal)).toContain('<abbr title="Strafschop">str.</abbr>')
    expect(seen({ penalty: true })).toBe('str.')
    expect(heard({ penalty: true })).toBe('Strafschop')
  })

  it('has no score in bold or in a colour', () => {
    expect(html({ score: { away: 1, home: 2 } })).not.toMatch(
      /class="(?!hf-short-goal"|hf-short-goal-piece"|hf-visually-hidden")/,
    )
  })

  it('shows nothing without a minute, a score or a penalty', () => {
    expect(html({})).toBe('')
    expect(hasShortGoal({ penalty: false, stoppageMinutes: 2 })).toBe(false)
    expect(hasShortGoal({ minute: 1 })).toBe(true)
    expect(hasShortGoal({ score: { away: 0, home: 0 } })).toBe(true)
    expect(hasShortGoal({ penalty: true })).toBe(true)
  })

  it('takes a class and other attributes of a span', () => {
    expect(html({ className: 'eigen', id: 'doelpunt', minute: 1 })).toContain(
      '<span id="doelpunt" class="hf-short-goal eigen">',
    )
  })

  it('keeps what stands before it with its first part, out of what a screen reader hears', () => {
    const goal = { lead: 'BAL', minute: 90, penalty: true, score: { away: 3, home: 0 } }
    const pieces = [...html({ home: false, ...goal }).matchAll(/<span class="hf-short-goal-piece">(.*?)<\/span>/g)]

    expect(pieces.map(([, piece]) => piece!.replace(/<[^>]*>/g, ''))).toEqual(['BAL 90’', '0–3', 'str.'])
    expect(seen(goal)).toBe('BAL 90’ 0–3 str.')
    expect(heard(goal)).not.toContain('BAL')
  })

  it('never breaks over two lines on its own', () => {
    const css = readFileSync(join(import.meta.dirname, 'short-goal.css'), 'utf8').replaceAll(/\/\*.*?\*\//gsu, '')

    expect(css).toMatch(/\.hf-short-goal,\s*\.hf-short-goal-piece \{\s*white-space: nowrap;/u)
  })
})
