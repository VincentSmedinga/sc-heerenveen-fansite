import type { Metadata } from 'next'

import { seasonOf } from '@fansite/db/season'

import { competitionTalliesOf } from '#src/competitionTally'
import { cupSeasonsOf, seasonsWithoutCup } from '#src/cup-europe-seasons'
import { cupFinalsWonOf } from '#src/cup-outcome'
import { cupRoundsOf } from '#src/cup-rounds'
import { CupBySeasonCard } from '#src/CupEuropeSeasonCards'
import { CupRoundsCard } from '#src/CupRoundsCard'
import { sourceOf } from '#src/match-sources'
import { OpponentsCredit } from '#src/OpponentViews'
import { getMatchPages } from '#src/report-data'
import { cupPath } from '#src/season-page'
import { ServerError } from '#src/ServerError'
import { cupKeyFigures } from '#src/statistics-key-figures'
import { loadAllSeasons, themeAllSeasonsMetadata } from '#src/theme-data'
import { ThemeNotice, ThemePage } from '#src/ThemePage'

/** The title, description and canonical address of Beker. */
export const cupMetadata = (): Promise<Metadata> => themeAllSeasonsMetadata(cupPath, 'KNVB Beker sinds 1990/91')

/**
 * Beker, `/wedstrijden/beker`: the KNVB Beker of every season since 1990/91 (#1938). It is a
 * theme page (see ThemePage) without a choice, so it reads no `?competitie=`. The card De beker
 * per seizoen is in the wide column, and Hoe ver we kwamen (#1939) in the narrow one, which
 * stays empty while no season has ended. Without a cup match there is a sentence in place of
 * the figures and the cards.
 */
export async function CupPage() {
  const loaded = await loadAllSeasons(cupPath)

  if (loaded.kind === 'error') {
    return <ServerError retryHref={cupPath} />
  }

  const { edited, matches, pages, seasons } = loaded
  const current = seasonOf(new Date())
  const cup = cupSeasonsOf(matches, current)

  if (cup.length === 0) {
    return <ThemePage notice={<ThemeNotice>We hebben nog geen bekerwedstrijden.</ThemeNotice>} theme="Beker" />
  }

  const since = seasons.at(-1) ?? '1990/91'
  const matchPages = await getMatchPages(cup.flatMap(({ last }) => last ?? []))
  const rounds = cupRoundsOf(cup, current)

  return (
    <ThemePage
      credit={<OpponentsCredit edited={edited} pages={pages} seasons={seasons} source={sourceOf(matches)} />}
      figures={cupKeyFigures({ competitions: competitionTalliesOf(matches), cupWins: cupFinalsWonOf(matches) }, since)}
      main={{
        cards: (
          <CupBySeasonCard
            current={current}
            matchPages={matchPages}
            seasons={cup}
            without={seasonsWithoutCup(seasons, cup, current)}
          />
        ),
        label: 'De beker',
      }}
      // The narrow column is named after the rounds, because a region and the card in it must
      // not have the same name.
      side={rounds.length === 0 ? undefined : { cards: <CupRoundsCard rounds={rounds} />, label: 'De rondes' }}
      theme="Beker"
    />
  )
}
