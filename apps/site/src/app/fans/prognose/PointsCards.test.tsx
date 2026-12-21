import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { CrowdText, PredictionsCard, ReadingCard, RulesCard } from './PointsCards'

describe('the sentence about how everybody did', () => {
  it('has the exact scores, the outcomes and the average from five predictions', () => {
    const html = renderToStaticMarkup(<CrowdText figures={{ average: 18.4, count: 54, exact: 6, outcome: 31 }} />)

    // The three sentences stand in one paragraph.
    expect(html).toContain(
      '<p>6 fans hadden de eindstand precies goed. 31 fans hadden de uitslag goed. Gemiddeld 18,4 punten, van 54 voorspellingen.</p>',
    )
  })

  it('says only how many under five, and no average', () => {
    const html = renderToStaticMarkup(<CrowdText figures={{ average: undefined, count: 3, exact: 1, outcome: 2 }} />)

    expect(html).toContain('3 fans voorspelden deze wedstrijd.')
    expect(html).not.toContain('Gemiddeld')
    expect(html).not.toContain('precies goed')
  })
})

describe('the card "Spelregels"', () => {
  it('has the short rules, the scoring from the numbers that the sum uses and the link to all rules', () => {
    const html = renderToStaticMarkup(<RulesCard />)

    for (const number of ['20', '10', '5', '2']) {
      expect(html).toContain(`>${number}<`)
    }

    expect(html).toContain('>Spelregels</h2>')
    expect(html).toContain('Je kunt wijzigen tot de aftrap.')
    expect(html).toContain('Precies goed')
    expect(html).toContain('Uitslag goed')
    expect(html).toContain('Eén doelpuntental goed')
    expect(html).not.toContain('<abbr')
    expect(html.match(/<th[^>]*scope="col"/g)).toHaveLength(3)
    expect(html).toContain('hf-card-soft')
    expect(html).toContain(
      '<a href="/fans/prognose/spelregels">Alle <span class="hf-icon-word">spelregel<span class="hf-icon-tail">s<svg',
    )
  })
})

describe('the card "Zo lees je het"', () => {
  it('names the four outcomes, each with a word and what it means', () => {
    const html = renderToStaticMarkup(<ReadingCard />)

    expect(html).toContain('>Zo lees je het</h2>')

    for (const [word, meaning] of [
      ['Alles goed', 'de score klopt'],
      ['Uitslag goed', 'winst, gelijk of verlies klopt'],
      ['Eén getal goed', 'de goals van één club kloppen'],
      ['Niets goed', 'geen punten'],
    ]) {
      expect(html).toContain(`<strong>${word}</strong> <span>${meaning}</span>`)
    }
  })
})

describe('the card "Je voorspellingen"', () => {
  const block = {
    date: 'za 21 november',
    match: 'sc Heerenveen – Fortuna Sittard',
    parts: [
      { guess: '1–0', label: 'Rust', outcome: 'exact', points: 10, result: '1–0' },
      { guess: '4–1', label: 'Eind', outcome: 'outcome', points: 10, result: '3–0' },
    ],
    total: 20,
  } as const

  it('has a block for each match, with the words of the outcomes', () => {
    const html = renderToStaticMarkup(<PredictionsCard blocks={[block]} />)

    expect(html).toContain('>Je voorspellingen</h2>')
    expect(html).toContain('sc Heerenveen – Fortuna Sittard')
    expect(html).toContain('Alles goed')
    expect(html).toContain('Uitslag goed')
  })

  it('says there is nothing yet, without a list', () => {
    const html = renderToStaticMarkup(<PredictionsCard blocks={[]} />)

    expect(html).toContain('Nog geen voorspelling met een uitslag.')
    expect(html).not.toContain('<ul')
  })

  it('has what is under the list, such as the link to the other seasons', () => {
    expect(renderToStaticMarkup(<PredictionsCard blocks={[block]} more={<p>Meer</p>} />)).toContain('<p>Meer</p>')
  })
})
