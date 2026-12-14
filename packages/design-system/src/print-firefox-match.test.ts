import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

// Firefox applies a container query on paper but does not lay the page out again, so a match
// page came out without its names, score and pitch (issue 2138). It gets the wide forms
// from the start instead: a copy of the rules of the queries. A test cannot print in
// Firefox, so it holds that each copy is there and stays the same as the query.

const read = (file: string) =>
  readFileSync(join(import.meta.dirname, 'components', file), 'utf8').replaceAll(/\/\*.*?\*\//gsu, '')

type Rule = { conditions: string[]; declaration: string; selector: string }

const squash = (text: string) => text.replaceAll(/\s+/gu, ' ').trim()

/** The selectors of a list, split at the commas that are not between brackets. */
const selectorsOf = (list: string) => list.split(/,(?![^(]*\))/u).map(squash)

/** A nested selector written out: `&` stands for the parent; without it the child follows. */
const nested = (parents: string[], child: string) =>
  parents.flatMap((parent) =>
    selectorsOf(child).map((selector) =>
      selector.includes('&') ? selector.replaceAll('&', parent) : squash(`${parent} ${selector}`),
    ),
  )

/** Every declaration of a stylesheet, with its selector and the at-rules around it. */
function rulesOf(css: string): Rule[] {
  const rules: Rule[] = []
  const open: { conditions: string[]; selectors: string[] }[] = [{ conditions: [], selectors: [''] }]
  let text = ''

  for (const character of css) {
    const { conditions, selectors } = open.at(-1) ?? { conditions: [], selectors: [''] }

    if (character === '{') {
      const prelude = squash(text)

      open.push(
        prelude.startsWith('@')
          ? { conditions: [...conditions, prelude], selectors }
          : { conditions, selectors: nested(selectors, prelude) },
      )
      text = ''
    } else if (character === ';' || character === '}') {
      if (squash(text).includes(':')) {
        rules.push(...selectors.map((selector) => ({ conditions, declaration: squash(text), selector })))
      }

      if (character === '}') open.pop()
      text = ''
    } else {
      text += character
    }
  }

  return rules
}

const firefoxOnPaper = ['@layer hf.print', '@media print and (width >= 40rem)', '@supports (-moz-appearance: none)']

/** The rules that only Firefox reads, on paper of 40 rem or more. */
const copiesOf = (file: string) =>
  rulesOf(read(file))
    .filter(({ conditions }) => firefoxOnPaper.every((condition, index) => conditions[index] === condition))
    .map((rule) => ({ ...rule, conditions: rule.conditions.slice(firefoxOnPaper.length) }))

/** The rules of the screen under a container query, without the query and the layer. */
const queriedIn = (file: string, query: string) =>
  rulesOf(read(file))
    .filter(({ conditions }) => conditions.includes(query))
    .map((rule) => ({
      ...rule,
      conditions: rule.conditions.filter((condition) => condition !== query && condition !== '@layer hf.components'),
    }))

const written = (rules: Rule[]) =>
  rules.map(({ conditions, declaration, selector }) => [...conditions, selector, declaration].join(' | '))

describe('the wide forms of a match on paper in Firefox', () => {
  it.each([
    ['match-header/match-header.css', '@container hf-match-header (inline-size >= 40rem)'],
    ['match-timeline/match-timeline.css', '@container hf-match-timeline (inline-size >= 40rem)'],
    ['match-neighbours/match-neighbours.css', '@container hf-match-neighbours (min-width: 30rem)'],
  ])('are the rules of the query in %s', (file, query) => {
    const queried = written(queriedIn(file, query))

    expect(queried.length).toBeGreaterThan(0)
    expect(written(copiesOf(file))).toEqual(queried)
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

  it('shows when a player went off, as a wide pitch does', () => {
    const file = 'match-pitch/pitch-player.css'
    const queried = queriedIn(file, '@container hf-match-pitch-field (min-width: 36rem)')

    expect(queried.length).toBeGreaterThan(0)
    // Only on the pitch of a match: the pitch of a season has no such query around it.
    expect(written(copiesOf(file))).toEqual(
      written(queried.map((rule) => ({ ...rule, selector: `.hf-match-pitch ${rule.selector}` }))),
    )
  })

  it('lays the pitch down as its queries do, with the height in rem instead of cqw', () => {
    const file = 'match-pitch/match-pitch.css'
    const wide = queriedIn(file, '@container hf-match-pitch (min-width: 40rem)')
    const rosters = wide.filter((rule) => rule.selector === '.hf-match-pitch-rosters')
    const pitch = wide.filter((rule) => rule.selector !== '.hf-match-pitch-rosters')
    // A wide window: the larger discs, under the same media query on paper.
    const discs = queriedIn(file, '@container hf-match-pitch not (max-width: 18rem)')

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
    const expected = [...pitch, ...rosters, ...discs].map((rule) => ({
      ...rule,
      declaration: height(rule),
      selector: rule.selector.startsWith('.hf-match-pitch >') ? rule.selector : `.hf-match-pitch ${rule.selector}`,
    }))

    expect(pitch.length).toBeGreaterThan(50)
    expect(rosters).toHaveLength(1)
    expect(discs.length).toBeGreaterThan(0)
    expect(written(copiesOf(file))).toEqual(written(expected))
  })
})
