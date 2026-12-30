import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { counted, DataLine, missingData, whateverChosen } from './DataLine'

const line = (props: Parameters<typeof DataLine>[0]) => renderToStaticMarkup(<DataLine {...props} />)

describe('missingData', () => {
  it('says in the singular and the plural how many we miss of what, in a whole sentence', () => {
    expect(missingData(13, 14, 'de doelpunten')).toBe('Van 1 van de 14 wedstrijden kennen we de doelpunten niet.')
    expect(missingData(1108, 1200, 'de minuten van de doelpunten')).toBe(
      'Van 92 van de 1.200 wedstrijden kennen we de minuten van de doelpunten niet.',
    )
  })

  it('speaks of the one when there is only one', () => {
    expect(missingData(0, 1, 'de scheidsrechter')).toBe('Van de wedstrijd kennen we de scheidsrechter niet.')
    expect(missingData(0, 1, 'het land', counted.players)).toBe('Van de speler kennen we het land niet.')
    expect(missingData(0, 1, 'de minuut', counted.goals)).toBe('Van het doelpunt kennen we de minuut niet.')
  })

  it('counts what the card counts', () => {
    expect(missingData(5, 7, 'het aantal toeschouwers', counted.homeMatches)).toBe(
      'Van 2 van de 7 thuiswedstrijden kennen we het aantal toeschouwers niet.',
    )
    expect(missingData(9, 12, 'de minuut', counted.goals)).toBe('Van 3 van de 12 doelpunten kennen we de minuut niet.')
  })

  it('says nothing when the data are complete', () => {
    expect(missingData(14, 14, 'de doelpunten')).toBeUndefined()
    expect(missingData(0, 0, 'de doelpunten')).toBeUndefined()
  })
})

describe('DataLine', () => {
  const sentence = 'Van 1 van de 14 wedstrijden kennen we de doelpunten niet.'

  it('puts a full stop between another limit and a sentence about missing data', () => {
    expect(line({ limits: ['alleen de Eredivisie'], missing: [sentence] })).toBe(
      `<p class="hf-meta hf-text-remark">Alleen de Eredivisie. ${sentence}</p>`,
    )
  })

  it('joins other limits with a comma, without a full stop when nothing is missing', () => {
    expect(line({ limits: ['alleen de Eredivisie', 'sinds 1990/91'], missing: [undefined] })).toBe(
      '<p class="hf-meta hf-text-remark">Alleen de Eredivisie, sinds 1990/91</p>',
    )
  })

  it('says of a card that doesn’t follow the choice what it counts, in the same words', () => {
    expect(line({ limits: whateverChosen('alle wedstrijden') })).toBe(
      '<p class="hf-meta hf-text-remark">Alle wedstrijden, ook bij een andere keuze</p>',
    )
  })

  it('joins the sentences about missing data with a space', () => {
    expect(line({ missing: [sentence, false, 'Van 2 wedstrijden kennen we het eerste doelpunt niet.'] })).toBe(
      `<p class="hf-meta hf-text-remark">${sentence} Van 2 wedstrijden kennen we het eerste doelpunt niet.</p>`,
    )
  })

  it('shows nothing without a limit and with complete data', () => {
    expect(line({})).toBe('')
    expect(line({ limits: [false], missing: [missingData(3, 3, 'de formatie')] })).toBe('')
  })
})
