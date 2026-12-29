import { encodePartProposal, oldSiteGoalsReason } from '@fansite/db/match-conflicts'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { DifferenceTable } from './DifferenceTable'

const words = { ours: 'Onze invoer', theirs: 'Wikipedia' }
const goal = (minute: number, player: string) => ({
  minute,
  ours: true,
  ownGoal: false,
  penalty: false,
  player,
  playerId: null,
  stoppageMinutes: null,
})
const match = {
  afterNinetyAgainst: null,
  afterNinetyFor: null,
  attendance: null,
  dateText: null,
  extraTime: false,
  goalsAgainst: 0,
  goalsFor: 2,
  kickoffAt: null,
  matchDate: '2026-08-01',
  note: null,
  penaltiesAgainst: null,
  penaltiesFor: null,
  referee: null,
  stadium: null,
  status: 'played' as const,
}

/** A difference in the goals, with the entry and Wikipedia side by side. */
const goals = (entry: ReturnType<typeof goal>[], wikipedia: ReturnType<typeof goal>[]) => ({
  newValue: 'de regel van Wikipedia',
  oldValue: 'onze regel',
  part: 'goals' as const,
  proposal: encodePartProposal('goals', { goals: [], match }, { entry, part: 'goals', wikipedia }),
  reason: 'iets anders',
})

const rowsOf = (html: string) =>
  [...html.matchAll(/<tr[^>]*>(.*?)<\/tr>/gu)].map(([, row]) =>
    [...row!.matchAll(/<t[hd][^>]*>(.*?)<\/t[hd]>/gu)].map(([, cell]) => cell!.replace(/<[^>]+>/gu, '')),
  )

describe('the table of what differs on the page of a match', () => {
  it('has a row for each difference, and the full goals under it', () => {
    const html = renderToStaticMarkup(
      <DifferenceTable
        difference={goals(
          [goal(63, 'Tom Jansen'), goal(75, 'Sem de Vries')],
          [goal(63, 'Tom Jansen'), goal(71, 'Sem de Vries')],
        )}
        words={words}
      />,
    )

    expect(rowsOf(html)).toEqual([
      ['Verschil', 'Onze invoer', 'Wikipedia'],
      ['Minuut', '75’ Sem de Vries', '71’ Sem de Vries'],
    ])
    expect(html).toMatch(/<caption[^>]*>Wat er verschilt bij de doelpunten<\/caption>/u)
    expect(html).toContain('<th scope="row">Minuut</th>')
    expect(html).toMatch(/<h3[^>]*>Alle doelpunten<\/h3>/u)
    expect(html).toContain('Onze invoer: 63’ Tom Jansen, 75’ Sem de Vries')
    expect(html).toContain('Wikipedia: 63’ Tom Jansen, 71’ Sem de Vries')
  })

  it('keeps two rows that say the same thing differs', () => {
    const html = renderToStaticMarkup(
      <DifferenceTable difference={goals([goal(10, 'Tom Jansen'), goal(20, 'Sem de Vries')], [])} words={words} />,
    )

    expect(rowsOf(html).slice(1)).toEqual([
      ['Ontbrekend doelpunt', '10’ Tom Jansen', 'geen'],
      ['Ontbrekend doelpunt', '20’ Sem de Vries', 'geen'],
    ])
  })

  it('has one row and no full lines for a result', () => {
    const html = renderToStaticMarkup(
      <DifferenceTable
        difference={{ newValue: '3–1', oldValue: '2–1', part: 'result', proposal: '{}', reason: 'iets anders' }}
        words={words}
      />,
    )

    expect(rowsOf(html).slice(1)).toEqual([['Uitslag', '2–1', '3–1']])
    expect(html).not.toContain('<h3')
  })

  it('has a row for each fact that differs between two sources, and the full lines (#2868)', () => {
    const facts = { attendance: 10000, note: null, referee: 'Piet Fluit', stadium: null }
    const html = renderToStaticMarkup(
      <DifferenceTable
        difference={{
          newValue: 'de regel van Wikipedia',
          oldValue: 'onze regel',
          part: 'facts',
          proposal: encodePartProposal(
            'facts',
            { goals: [], match },
            { entry: facts, part: 'facts', wikipedia: { ...facts, attendance: 11000 } },
          ),
          reason: 'iets anders',
        }}
        words={{ ours: 'Het boek', theirs: 'Wikipedia' }}
      />,
    )

    expect(rowsOf(html).slice(1)).toEqual([['Toeschouwers', '10.000', '11.000']])
    expect(html).toMatch(/<h3[^>]*>Alle gegevens<\/h3>/u)
  })

  it('names the two sources in the heads, and shows one row of full values once', () => {
    const html = renderToStaticMarkup(
      <DifferenceTable
        difference={{ newValue: '11.000', oldValue: '10.000', part: 'facts', proposal: '{}', reason: 'iets anders' }}
        words={{ ours: 'Het boek', theirs: 'Wikipedia' }}
      />,
    )

    expect(rowsOf(html)).toEqual([
      ['Verschil', 'Het boek', 'Wikipedia'],
      ['Gegevens', '10.000', '11.000'],
    ])
    expect(html).not.toContain('Alle gegevens')
    expect(html).not.toContain('Het boek: 10.000')
  })

  it('keeps the two lines, without a table, for the kept goals of the old Fansite', () => {
    const html = renderToStaticMarkup(
      <DifferenceTable difference={{ ...goals([], []), reason: oldSiteGoalsReason }} words={words} />,
    )

    expect(html).not.toContain('<table')
    expect(html).toContain('Onze invoer: onze regel')
    expect(html).toContain('Wikipedia: de regel van Wikipedia')
  })
})
