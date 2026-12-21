import type { ReactNode } from 'react'

import { seasonOf } from '@fansite/db/season'
import { formatNumber } from '@fansite/design-system/number'

import { reasonOf } from '#src/errors'
import { fantestPath } from '#src/fans/fantest'
import { fjouwerPath } from '#src/fans/fjouwer'
import { fourFigures, predictionFigures, quizFigures, ratingFigures } from '#src/fans/game-figures'
import { GameStatisticsCard } from '#src/fans/GameCards'
import { predictionPath } from '#src/fans/prediction'
import { ratingPath } from '#src/fans/rating'

import type { GameCardData } from './game-card-data'

// The rows of the page Fans for a visitor who is not logged in (#2271): per game the card that
// says what the game is, and beside it the card "In cijfers" with the figures of the game. The
// figures are the ones of the pages of the games, always as they are and with no threshold.

/** What a game says to a visitor, and the way to its page. */
export const invitations = [
  {
    action: { href: predictionPath, label: 'Naar de Prognose', type: 'link' },
    game: 'prognose',
    heading: 'Prognose',
    invitation: 'Voorspel de rust- en eindstand van de volgende wedstrijd.',
  },
  {
    action: { href: ratingPath, label: 'Naar de Uitblinker', type: 'link' },
    game: 'uitblinker',
    heading: 'Uitblinker',
    invitation: 'Geef de spelers van de laatste wedstrijd een cijfer.',
  },
  {
    action: { href: fjouwerPath, label: 'Naar Fjouwer', type: 'link' },
    game: 'fjouwer',
    heading: 'Fjouwer',
    invitation: 'Kies de vier spelers die voor jou punten halen.',
  },
  {
    action: { href: fantestPath, label: 'Naar de Fantest', type: 'link' },
    game: 'fantest',
    heading: 'Fantest',
    invitation: 'Beantwoord elke maand tien vragen over sc Heerenveen.',
  },
] as const satisfies readonly (Pick<GameCardData, 'action' | 'game' | 'heading'> & { invitation: string })[]

/** The card "In cijfers" of a game, or `undefined` when the figures can't be read. */
export async function readStatisticsCard(
  game: GameCardData['game'],
  heading: string,
  now = new Date(),
): Promise<ReactNode> {
  const season = seasonOf(now)
  // The four cards on the page each have a name of their own, for the list of landmarks.
  const name = { heading: `In cijfers van ${heading}`, id: `in-cijfers-${game}` }

  try {
    switch (game) {
      case 'fantest': {
        const archive = await quizFigures()

        return (
          <GameStatisticsCard
            extra={[{ figure: formatNumber(archive.played), label: 'keer gespeeld, toen' }]}
            figures={{
              archive: { count: archive.quizzes, label: 'Fantesten in het archief van de Fansite, 2001 tot 2005' },
            }}
            game="fantest"
            {...name}
          />
        )
      }
      case 'fjouwer': {
        const figures = await fourFigures(season)

        return (
          <GameStatisticsCard
            extra={[{ figure: 'Nieuw', label: 'dit seizoen: de eerste stand is van jou en de anderen' }]}
            figures={{ season: { count: figures.season, label: 'fans kozen dit seizoen hun vier' } }}
            game="fjouwer"
            {...name}
          />
        )
      }
      case 'prognose': {
        const figures = await predictionFigures(season)

        return (
          <GameStatisticsCard
            figures={{
              archive: { count: figures.archive, label: 'voorspellingen in het archief van de Fansite, 2001 tot 2007' },
              season: { count: figures.season, label: 'fans voorspelden dit seizoen' },
            }}
            game="prognose"
            {...name}
          />
        )
      }
      case 'uitblinker': {
        const figures = await ratingFigures(season)

        return (
          <GameStatisticsCard
            figures={{
              archive: { count: figures.archive, label: 'cijfers in het archief van de Fansite, 2001 tot 2007' },
              season: { count: figures.season, label: 'fans gaven dit seizoen cijfers' },
            }}
            game="uitblinker"
            {...name}
          />
        )
      }
    }
  } catch (error) {
    console.error(`Could not read the figures of the game ${game} for the page Fans: ${reasonOf(error)}`)

    return null
  }
}
