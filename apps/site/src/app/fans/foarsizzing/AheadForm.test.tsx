import type * as React from 'react'

import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { AheadState } from '#src/fans/prediction'

import { AheadForm, type AheadItem } from './AheadForm'

const { useActionState } = vi.hoisted(() => ({ useActionState: vi.fn() }))

vi.mock('react', async (importOriginal) => ({ ...(await importOriginal<typeof React>()), useActionState }))
vi.mock('./actions', () => ({ savePredictionsAction: vi.fn() }))

const item = (matchId: number, opponent: string): AheadItem => ({
  awayName: opponent,
  homeName: 'sc Heerenveen',
  info: null,
  matchId,
  open: true,
  opponent,
  saved: undefined,
})
const items = [item(7, 'FC Twente'), item(8, 'SV Proefdorp')]
const values = { fullTimeAway: '1', fullTimeHome: '2', halftimeAway: '0', halftimeHome: '1' }
const render = (state: AheadState) => {
  useActionState.mockReturnValue([state, vi.fn()])

  return renderToStaticMarkup(<AheadForm items={items} />)
}

beforeEach(() => {
  useActionState.mockReset()
})

describe('the form of the matches after the next', () => {
  it('has the notice in the page from the start, empty', () => {
    const html = render({ results: {} })

    expect(html).toMatch(/<p[^>]*id="voorspelling-vooruit-melding"[^>]*role="status"[^>]*><\/p>/)
    expect(html).not.toContain('Je voorspelling staat')
  })

  it('says per match what was stored, and what could not be', () => {
    const html = render({
      results: {
        7: { errors: {}, saved: { changed: false }, values },
        8: { errors: {}, failure: 'closed', values },
      },
    })

    expect(html).toContain('FC Twente: Je voorspelling staat. Rust 1–0, eind 2–1.')
    expect(html).toContain('SV Proefdorp: De wedstrijd is al begonnen of het formulier is dicht.')
  })

  it('says that nothing was stored when everything was left empty', () => {
    const html = render({
      results: { 7: { empty: true, errors: {}, values: {} }, 8: { empty: true, errors: {}, values: {} } },
    })

    expect(html).toContain('Je hebt niets ingevuld, dus er is niets opgeslagen.')
    expect(html).not.toContain('Er ontbreekt nog iets')
  })

  it('names the match in each error of the summary, which links to the field, and shows it at the field', () => {
    const html = render({
      results: {
        7: { empty: true, errors: {}, values: {} },
        8: { errors: { fullTimeAway: 'Vul de goals van SV Proefdorp bij de eindstand in.' }, values },
      },
    })

    expect(html).toContain('Er ontbreekt nog iets')
    expect(html).toContain('href="#voorspelling-8-fullTimeAway"')
    expect(html).toContain('SV Proefdorp: Vul de goals van SV Proefdorp bij de eindstand in.')
    expect(html).toContain('Fout: Vul de goals van SV Proefdorp bij de eindstand in.')
    expect(html).not.toContain('Je hebt niets ingevuld')
  })

  it('keeps what was typed in the fields of its own match', () => {
    const html = render({ results: { 8: { errors: { halftimeHome: 'Fout' }, values } } })

    expect(html).toMatch(/name="8-fullTimeHome"[^>]*value="2"|value="2"[^>]*name="8-fullTimeHome"/)
  })
})
