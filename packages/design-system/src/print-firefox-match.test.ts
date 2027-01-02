import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { type Rule, rulesOf } from './css-rules'

// Firefox applies a container query on paper but does not lay the page out again, so a match
// page came out without its names, score and pitch (issue 2138). It gets the wide forms
// from the start instead: a copy of the rules of the queries. A test cannot print in
// Firefox, so it holds that each copy is there and stays the same as the query.

const read = (file: string) => readFileSync(join(import.meta.dirname, 'components', file), 'utf8')

const firefoxOnPaper = ['@layer hf.print', '@media print and (width >= 40rem)', '@supports (-moz-appearance: none)']

/** The rules that only Firefox reads, on paper of 40 rem or more. */
const copiesOf = (file: string) =>
  rulesOf(read(file))
    .filter(({ conditions }) => firefoxOnPaper.every((condition, index) => conditions[index] === condition))
    .map((rule) => ({ ...rule, conditions: rule.conditions.slice(firefoxOnPaper.length) }))

/** The rules of the screen under a container query, without the query and the layer. */
const queriedIn = (file: string, query: string) =>
  rulesOf(read(file))
    .filter(({ conditions }) => conditions.includes(query) && !conditions.includes('@layer hf.print'))
    .map((rule) => ({
      ...rule,
      conditions: rule.conditions.filter((condition) => condition !== query && condition !== '@layer hf.components'),
    }))

const written = (rules: Rule[]) =>
  rules.map(({ conditions, declaration, selector }) => [...conditions, selector, declaration].join(' | '))

describe('the wide forms of a match on paper in Firefox', () => {
  it.each([
    ['match-neighbours/match-neighbours.css', '@container hf-match-neighbours (min-width: 30rem)'],
    ['season-neighbours/season-neighbours.css', '@container hf-season-neighbours (min-width: 30rem)'],
  ])('are the rules of the query in %s', (file, query) => {
    const queried = written(queriedIn(file, query))

    expect(queried.length).toBeGreaterThan(0)
    expect(written(copiesOf(file))).toEqual(queried)
  })

  it('gives the head of a match the rules of its two queries, and no container of its own', () => {
    const file = 'match-header/match-header.css'
    const property = ({ declaration }: Rule) => declaration.split(':')[0]
    const roomier = queriedIn(file, '@container hf-match-header (inline-size >= 40rem)')
    // On paper of 40 rem both queries apply, so a rule of the second one takes the place of
    // the same property in the first.
    const phone = queriedIn(file, '@container hf-match-header (inline-size >= 19rem)')
    const same = (one: Rule, other: Rule) => one.selector === other.selector && property(one) === property(other)
    const queried = [
      ...phone.map((rule) => roomier.find((other) => same(other, rule)) ?? rule),
      // The goals beside each other are for a wide place alone.
      ...roomier.filter((rule) => !phone.some((other) => same(other, rule))),
    ]

    // The air around the result, and the goals beside each other.
    expect(roomier).toHaveLength(3)
    expect(written(queried)).toContain(written(roomier)[0])
    expect(written(copiesOf(file))).toEqual(written(queried))
    // With a container Firefox would apply a query on narrow paper too, and print nothing.
    expect(rulesOf(read(file))).toContainEqual({
      conditions: ['@layer hf.print', '@media print', '@supports (-moz-appearance: none)'],
      declaration: 'container-type: normal',
      selector: '.hf-match-header',
    })
  })

  it('puts the substitutes of two teams side by side, and leaves one list its full width', () => {
    const file = 'match-substitutes/match-substitutes.css'
    const queried = queriedIn(file, '@container hf-match-substitutes (min-width: 22rem)')

    expect(queried.length).toBeGreaterThan(0)
    // The rule for one list is stronger in the query's layer and would lose to the copy.
    expect(written(copiesOf(file))).toEqual(
      written(queried.map((rule) => ({ ...rule, selector: `${rule.selector}:not(:has(> :only-child))` }))),
    )
  })

  it('lays the pitch down as its queries do, with the height in rem instead of cqw', () => {
    const file = 'match-pitch/match-pitch.css'
    // What is for the screen only, the pitch that runs to the edges of its card, has no copy.
    const wide = queriedIn(file, '@container hf-match-pitch (min-width: 40rem)').filter(
      ({ conditions }) => !conditions.includes('@media screen'),
    )
    // The lists of the teams follow the pitch, in their own order: that of one list alone is
    // stronger than that of the two side by side, so it stands after it.
    const isRosters = ({ selector }: Rule) => selector.startsWith('.hf-match-pitch-rosters')
    const rosters = wide.filter(isRosters)
    const pitch = wide.filter((rule) => !isRosters(rule))
    // A player who stands a line lower, up to a width that paper does not reach.
    const lowered = queriedIn(file, '@container hf-match-pitch (min-width: 40rem) and (max-width: 50rem)')

    // Without a query Firefox does not know the width of the field: the pitch on paper is
    // about 40 rem wide, and half of that with one team.
    const height = ({ declaration, selector }: Rule) =>
      declaration.replace(
        /^(--hf-pitch-landscape-height): ([\d.]+)cqw$/u,
        (_, name, share) =>
          `${name}: calc(${selector.includes('-field-half') ? 20 : 40}rem * ${Number((Number(share) / 100).toFixed(4))})`,
      )

    // The sketch of a formation and the pitch of a season have the same classes but are no
    // container of this name, so each copy names the pitch of a match.
    const expected = [...pitch, ...rosters, ...lowered].map((rule) => ({
      ...rule,
      declaration: height(rule),
      selector: rule.selector.startsWith('.hf-match-pitch ') ? rule.selector : `.hf-match-pitch ${rule.selector}`,
    }))

    expect(pitch.length).toBeGreaterThan(50)
    expect(rosters).toHaveLength(7)
    expect(lowered.length).toBeGreaterThan(0)
    // Only a copy has this one: a Firefox that laid the screen out narrow would print the
    // square of an upright half (#3082).
    const isSquareOff = ({ declaration }: Rule) => declaration === 'content: none'
    const copies = copiesOf(file)

    expect(written(copies.filter(isSquareOff))).toEqual([
      '.hf-match-pitch .hf-match-pitch-field-half::after | content: none',
    ])
    expect(written(copies.filter((rule) => !isSquareOff(rule)))).toEqual(written(expected))
  })
})
