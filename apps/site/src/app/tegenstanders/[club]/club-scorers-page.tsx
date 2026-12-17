import type { Metadata } from 'next'

import { Text, TopScorersTable } from '@fansite/design-system'
import { formatNumber } from '@fansite/design-system/number'
import { notFound } from 'next/navigation'

import type { SearchParams } from '#src/season-page'

import { competitionParam, competitionWords, parseCompetition } from '#src/competition'
import { DataLine, missingData } from '#src/DataLine'
import { ListPage } from '#src/ListPage'
import { sourceName, sourceOf } from '#src/match-sources'
import { competitionNames, scorersCoverage, topScorersOf } from '#src/matches'
import { onePlayerPlace } from '#src/MatchViews'
import { seasonPageMetadata } from '#src/metadata'
import { clubScorersAddress, hasClubScorers, meetingsOf, opponentsPath, seasonsOf } from '#src/opponents'
import { OpponentsCredit } from '#src/OpponentViews'
import { ServerError } from '#src/ServerError'

import { failedMetadata, loadClub } from '../opponents-pages'

/** The title, description and canonical address of the page, or none when it is not found. */
export async function clubScorersMetadata(slug: string): Promise<Metadata> {
  const loaded = await loadClub(slug)

  if (loaded.kind === 'error') {
    return failedMetadata()
  }

  if (loaded.kind === 'unknown' || !hasClubScorers(loaded.page.matches)) {
    return {}
  }

  const { name } = loaded.page.club

  return seasonPageMetadata(opponentsPath, clubScorersAddress(slug), {
    description: `Elke speler van sc Heerenveen die tegen ${name} scoorde, met het aantal doelpunten en de bron erbij: ${sourceName(sourceOf(loaded.page.matches))}.`,
    title: `Doelpuntenmakers tegen ${name}`,
  })
}

/**
 * Doelpuntenmakers tegen <club>, `/tegenstanders/<club>/doelpuntenmakers` (#727): every
 * player of sc Heerenveen who scored against the club, a row for each, as the card
 * "Doelpuntenmakers tegen …" on the page of the club counts them (the same matches, the same
 * `topScorersOf`), so the top of this list is the card. The card leads here when it shows only
 * the top 5. A club that has no such card (`hasClubScorers`), a slug no club has and a choice
 * of competition that is not known, or given twice, are the page "niet gevonden". It works
 * without JavaScript.
 */
export async function ClubScorersPage({ searchParams, slug }: { searchParams: Promise<SearchParams>; slug: string }) {
  const competition = parseCompetition((await searchParams)[competitionParam])
  const loaded = await loadClub(slug)

  if (competition === undefined || loaded.kind === 'unknown') {
    notFound()
  }

  if (loaded.kind === 'error') {
    return <ServerError retryHref={clubScorersAddress(slug)} />
  }

  const { club, matches } = loaded.page

  if (!hasClubScorers(matches)) {
    notFound()
  }

  const counted = meetingsOf(matches, competition)
  const scorers = topScorersOf(counted, competition)
  const { known, played } = scorersCoverage(counted, competition)
  const words = competitionWords(
    competition,
    meetingsOf(matches, 'all').map((match) => match.competition),
  )
  const line =
    scorers.length === 1
      ? `1 speler scoorde tegen ${club.name}, in ${words}.`
      : `${formatNumber(scorers.length)} spelers scoorden tegen ${club.name}, in ${words}.`

  return (
    <ListPage
      address={clubScorersAddress(slug)}
      back={{ anchor: 'doelpuntenmakers', label: club.name, path: `${opponentsPath}/${slug}` }}
      competition={competition}
      credit={
        <OpponentsCredit
          edited={loaded.edited}
          pages={loaded.pages}
          seasons={seasonsOf(counted)}
          source={sourceOf(counted)}
        />
      }
      line={scorers.length === 0 ? undefined : line}
      matches={matches}
      title={`Doelpuntenmakers tegen ${club.name}`}
    >
      {scorers.length === 0 ? (
        <Text>We hebben geen doelpuntenmakers van deze wedstrijden.</Text>
      ) : (
        <>
          <TopScorersTable
            caption={`Doelpuntenmakers van sc Heerenveen tegen ${club.name}, in ${competitionNames(counted, competition)}`}
            rows={scorers.map((scorer) => onePlayerPlace(scorer))}
          />
          <DataLine missing={[missingData(known, played, 'de doelpuntenmakers')]} />
        </>
      )}
    </ListPage>
  )
}
