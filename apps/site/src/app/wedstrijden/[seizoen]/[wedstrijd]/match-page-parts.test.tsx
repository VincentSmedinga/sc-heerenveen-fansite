import type { Match } from '@fansite/db/schema'

import { afterEach, describe, expect, it, vi } from 'vitest'

import { readFjouwerCard } from '#src/FjouwerCrowdCard'
import { readNewMatchRatings, readOldMatchRatings } from '#src/MatchRatingsCard'
import { readOldPredictionCrowd, readPredictionCrowd } from '#src/PredictionCrowdCard'

import { readFanCards } from './match-page-parts'

vi.mock('#src/FjouwerCrowdCard', () => ({ FjouwerCrowdCard: () => null, readFjouwerCard: vi.fn() }))
vi.mock('#src/MatchRatingsCard', () => ({
  NewMatchRatingsCard: () => null,
  OldMatchRatingsCard: () => null,
  readNewMatchRatings: vi.fn(),
  readOldMatchRatings: vi.fn(),
  uitblinkerAppearance: vi.fn(),
}))
vi.mock('#src/PredictionCrowdCard', () => ({
  OldPredictionCrowdCard: () => null,
  PredictionCrowdCard: () => null,
  readOldPredictionCrowd: vi.fn(),
  readPredictionCrowd: vi.fn(),
}))

const bookMatch = (previousSources: Match['previousSources']) =>
  ({ dataSource: 'jubileumboek', id: 1, previousSources }) as Match

afterEach(() => {
  vi.clearAllMocks()
})

describe('the cards of the supporters on a match of the centenary book', () => {
  it('are those of an old match when it came from the archive of the Fansite', async () => {
    await readFanCards(bookMatch(['oude-fansite']), new Map())

    expect(readOldMatchRatings).toHaveBeenCalled()
    expect(readOldPredictionCrowd).toHaveBeenCalled()
    expect(readNewMatchRatings).not.toHaveBeenCalled()
  })

  it('are those of any other match when it came from Wikipedia', async () => {
    await readFanCards(bookMatch(['wikipedia']), new Map())

    expect(readNewMatchRatings).toHaveBeenCalled()
    expect(readPredictionCrowd).toHaveBeenCalled()
    expect(readFjouwerCard).toHaveBeenCalled()
    expect(readOldMatchRatings).not.toHaveBeenCalled()
    expect(readOldPredictionCrowd).not.toHaveBeenCalled()
  })
})
