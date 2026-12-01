import type { Metadata } from 'next'

import { seasonOf } from '@fansite/db/season'

import { matchLink } from '#src/cijfers-search'
import { competitionTalliesOf } from '#src/competitionTally'
import { CompetitionTallyCard } from '#src/CompetitionTallyCard'
import { countryTalliesOf } from '#src/countryTally'
import { CountryTallyCard } from '#src/CountryTallyCard'
import { cupSeasonsOf, europeSeasonsOf, seasonsWithoutCup } from '#src/cup-europe-seasons'
import { cupFinalsWonOf } from '#src/cup-outcome'
import { CupBySeasonCard, EuropeBySeasonCard } from '#src/CupEuropeSeasonCards'
import { europeValues } from '#src/match-search'
import { sourceOf } from '#src/match-sources'
import { OpponentsCredit } from '#src/OpponentViews'
import { getMatchPages } from '#src/report-data'
import { cupEuropePath } from '#src/season-page'
import { ServerError } from '#src/ServerError'
import { cupEuropeKeyFigures } from '#src/statistics-key-figures'
import { loadAllSeasons, readSearchableMatches, themeAllSeasonsMetadata } from '#src/theme-data'
import { ThemeNotice, ThemePage } from '#src/ThemePage'

/** The title, description and canonical address of Beker en Europa. */
export const cupEuropeMetadata = (): Promise<Metadata> =>
  themeAllSeasonsMetadata(cupEuropePath, 'Beker en Europa sinds 1990/91')

/**
 * Beker en Europa, `/wedstrijden/beker-en-europa`: our matches since 1990/91 split by
 * competition. It is a theme page (see ThemePage) without a choice, so it reads no
 * `?competitie=`, with two columns as wide as each other: on the left Per competitie, with
 * every kind of competition, and De beker per seizoen, and on the right Europa per land, with
 * every European match, and Europa per seizoen (#1819). Without a European match there is no
 * second column, and without a played match there is a sentence in place of the figures and
 * the cards.
 */
export async function CupEuropePage() {
  const loaded = await loadAllSeasons(cupEuropePath)

  if (loaded.kind === 'error') {
    return <ServerError retryHref={cupEuropePath} />
  }

  const { edited, matches, pages, seasons } = loaded
  const competitions = competitionTalliesOf(matches)

  if (competitions.length === 0) {
    return <ThemePage notice={<ThemeNotice>We hebben nog geen uitslagen.</ThemeNotice>} theme="Beker en Europa" />
  }

  const countries = countryTalliesOf(matches)
  const current = seasonOf(new Date())
  const cup = cupSeasonsOf(matches, current)
  const europe = europeSeasonsOf(matches)
  const since = seasons.at(-1) ?? '1990/91'
  const [searchable, matchPages] = await Promise.all([
    readSearchableMatches(cupEuropePath),
    getMatchPages(cup.flatMap(({ last }) => last ?? [])),
  ])

  return (
    <ThemePage
      columns="equal"
      credit={<OpponentsCredit edited={edited} pages={pages} seasons={seasons} source={sourceOf(matches)} />}
      figures={cupEuropeKeyFigures({ competitions, countries, cupWins: cupFinalsWonOf(matches) }, since)}
      main={{
        cards: (
          <>
            <CompetitionTallyCard
              matchLink={(value) => matchLink(searchable, { competition: 'all' }, { competitions: [value] })}
              since={since}
              tallies={competitions}
            />
            <CupBySeasonCard
              current={current}
              matchPages={matchPages}
              seasons={cup}
              without={seasonsWithoutCup(seasons, cup, current)}
            />
          </>
        ),
        label: 'De competities',
      }}
      side={
        // A European match that is still to come gives a season, and no country yet.
        europe.length === 0
          ? undefined
          : {
              cards: (
                <>
                  <CountryTallyCard
                    matchLink={(country) =>
                      matchLink(searchable, { competition: 'all' }, { competitions: [...europeValues], country })
                    }
                    tallies={countries}
                  />
                  <EuropeBySeasonCard current={current} seasons={europe} />
                </>
              ),
              label: 'Europa',
            }
      }
      theme="Beker en Europa"
    />
  )
}
