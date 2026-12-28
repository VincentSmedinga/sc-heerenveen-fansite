import type { Metadata } from 'next'

import { CompetitionSeasonPicker } from '#src/CompetitionSeasonPicker'
import { countryTalliesOf } from '#src/countryTally'
import { CountryTallyCard } from '#src/CountryTallyCard'
import { europeSeasonsOf } from '#src/cup-europe-seasons'
import { EuropeBySeasonCard } from '#src/CupEuropeSeasonCards'
import { matchLink } from '#src/match-links'
import { europeValues } from '#src/match-search'
import { sourceOf } from '#src/match-sources'
import { OpponentsCredit } from '#src/OpponentViews'
import { europePath } from '#src/season-page'
import { ServerError } from '#src/ServerError'
import { europeKeyFigures } from '#src/statistics-key-figures'
import { loadAllSeasons, readSearchableMatches, themeAllSeasonsMetadata } from '#src/theme-data'
import { ThemeNotice, ThemePage } from '#src/ThemePage'

/** The title, description and canonical address of Europa. */
export const europeMetadata = (): Promise<Metadata> => themeAllSeasonsMetadata(europePath, 'Europa sinds 1990/91')

/**
 * Europa, `/wedstrijden/europa`: our European seasons since 1990/91 and the countries of our
 * opponents there (#1938). It is a theme page (see ThemePage) whose only choice is the season,
 * so it reads no `?competitie=`, with two columns as wide as each other: Per seizoen on the
 * left and Europa per land on the right. A European match that is still to come gives a season,
 * and no country yet, so then there is no second column. Without a European match there is a
 * sentence in place of the figures and the cards.
 */
export async function EuropePage() {
  const loaded = await loadAllSeasons(europePath)

  if (loaded.kind === 'error') {
    return <ServerError retryHref={europePath} />
  }

  const { edited, matches, pages, seasons } = loaded
  const europe = europeSeasonsOf(matches)

  if (europe.length === 0) {
    return <ThemePage notice={<ThemeNotice>We hebben nog geen Europese wedstrijden.</ThemeNotice>} theme="Europa" />
  }

  const countries = countryTalliesOf(matches)
  const since = seasons.at(-1) ?? '1990/91'
  const searchable = countries.length === 0 ? [] : await readSearchableMatches(europePath)

  return (
    <ThemePage
      choices={<CompetitionSeasonPicker path={europePath} seasons={europe.map(({ season }) => season)} />}
      columns="equal"
      credit={<OpponentsCredit edited={edited} pages={pages} seasons={seasons} source={sourceOf(matches)} />}
      figures={europeKeyFigures(countries, since)}
      main={{
        cards: <EuropeBySeasonCard seasons={europe} />,
        label: 'De seizoenen',
      }}
      side={
        countries.length === 0
          ? undefined
          : {
              cards: (
                <CountryTallyCard
                  matchLink={(country) =>
                    matchLink(searchable, { competition: 'all' }, { competitions: [...europeValues], country })
                  }
                  tallies={countries}
                />
              ),
              label: 'De landen',
            }
      }
      theme="Europa"
    />
  )
}
