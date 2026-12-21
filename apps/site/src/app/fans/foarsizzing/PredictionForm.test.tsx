import type * as React from 'react'

import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { PredictionState } from '#src/fans/prediction'

import { PredictionForm } from './PredictionForm'

const { useActionState } = vi.hoisted(() => ({ useActionState: vi.fn() }))

vi.mock('react', async (importOriginal) => ({ ...(await importOriginal<typeof React>()), useActionState }))
vi.mock('./actions', () => ({ savePredictionAction: vi.fn() }))

const values = { fullTimeAway: '1', fullTimeHome: '2', halftimeAway: '0', halftimeHome: '1' }
const afterSave: PredictionState = { errors: {}, saved: { changed: false }, values }
const before: PredictionState = { errors: {}, values: {} }

const render = () =>
  renderToStaticMarkup(
    <PredictionForm awayName="FC Twente" homeName="sc Heerenveen" matchId={7} opponent="FC Twente" saved={undefined} />,
  )

beforeEach(() => {
  useActionState.mockReset()
})

describe('the form of a prediction', () => {
  it('is open, with the grid and the button and nothing else under the fields', () => {
    useActionState.mockReturnValue([before, vi.fn()])

    const html = render()

    expect(html).not.toContain('<details')
    expect(html).toContain('Ruststand')
    expect(html).toContain('Voorspelling opslaan')
    // The line about 90 minutes is in the rules, and so is the link to them.
    expect(html).not.toContain('Na 90 minuten')
    expect(html).not.toContain('/fans/foarsizzing/spelregels')
  })

  it('keeps the legend "Jouw voorspelling" for a screen reader and does not show it', () => {
    useActionState.mockReturnValue([before, vi.fn()])

    expect(render()).toMatch(/<legend class="[^"]*hf-visually-hidden[^"]*">Jouw voorspelling<\/legend>/)
  })

  it('says that the prediction stands after a save, and does not ask for a reminder: that switch is on Mijn account', () => {
    useActionState.mockReturnValue([afterSave, vi.fn()])

    const html = render()

    expect(html).toContain('Je voorspelling staat.')
    expect(html).not.toContain('herinnering')
    expect(html).not.toContain('/fans/mijn-account')
  })
})
