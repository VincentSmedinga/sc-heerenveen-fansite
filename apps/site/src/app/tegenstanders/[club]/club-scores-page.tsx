import type { Metadata } from 'next'

import { Text } from '@fansite/design-system'
import { notFound } from 'next/navigation'

import type { SearchParams } from '#src/season-page'

import { competitionParam, competitionWords, parseCompetition } from '#src/competition'
import { ListPage } from '#src/ListPage'
import { matchLinksOf } from '#src/match-links'
import { sourceName, sourceOf } from '#src/match-sources'
import { countScores, hasScoreList } from '#src/matches'
import { scoreCountsCard } from '#src/matchShortcuts'
import { ScoreCountsBody } from '#src/MatchViews'
import { seasonPageMetadata } from '#src/metadata'
import { clubScoresAddress, meetingsOf, noMeetingsSentence, opponentsPath, seasonsOf } from '#src/opponents'
import { OpponentsCredit } from '#src/OpponentViews'
import { ServerError } from '#src/ServerError'
import { readSearchableMatches } from '#src/theme-data'

import { failedMetadata, loadClub } from '../opponents-pages'

/** The title, description and canonical address of the page, or none when it is not found. */
export async function clubScoresMetadata(slug: string): Promise<Metadata> {
  const loaded = await loadClub(slug)

  if (loaded.kind === 'error') {
    return failedMetadata()
  }

  if (loaded.kind === 'unknown' || !hasScoreList(loaded.page.matches)) {
    return {}
  }

  const { name } = loaded.page.club

  return seasonPageMetadata(opponentsPath, clubScoresAddress(slug), {
    description: `Elke uitslag van sc Heerenveen tegen ${name}, met hoe vaak die voorkwam en de bron erbij: ${sourceName(sourceOf(loaded.page.matches))}.`,
    title: `Uitslagen tegen ${name}`,
  })
}

/**
 * Uitslagen tegen <club>, `/tegenstanders/<club>/uitslagen` (#2615): every score against the
 * club, in the form of the card Uitslagen geteld on the page of the club, which shows the most
 * frequent ones and leads here. A club whose card is whole (`hasScoreList`, over every
 * competition), a slug no club has and a choice of competition that is not known, or given
 * twice, are the page "niet gevonden". It works without JavaScript.
 */
export async function ClubScoresPage({ searchParams, slug }: { searchParams: Promise<SearchParams>; slug: string }) {
  const competition = parseCompetition((await searchParams)[competitionParam])
  const loaded = await loadClub(slug)

  if (competition === undefined || loaded.kind === 'unknown') {
    notFound()
  }

  if (loaded.kind === 'error') {
    return <ServerError retryHref={clubScoresAddress(slug)} />
  }

  const { club, matches } = loaded.page

  if (!hasScoreList(matches)) {
    notFound()
  }

  const counted = meetingsOf(matches, competition)
  const words = competitionWords(
    competition,
    meetingsOf(matches, 'all').map((match) => match.competition),
  )

  return (
    <ListPage
      address={clubScoresAddress(slug)}
      back={{
        anchor: scoreCountsCard.id,
        label: `Terug naar sc Heerenveen tegen ${club.name}`,
        path: `${opponentsPath}/${slug}`,
      }}
      competition={competition}
      credit={
        <OpponentsCredit
          edited={loaded.edited}
          pages={loaded.pages}
          seasons={seasonsOf(counted)}
          source={sourceOf(counted)}
        />
      }
      title={`Uitslagen tegen ${club.name}`}
    >
      {counted.length === 0 ? (
        <Text>{noMeetingsSentence(matches, competition)}</Text>
      ) : (
        <ScoreCountsBody
          counts={countScores(counted)}
          search={matchLinksOf(await readSearchableMatches(clubScoresAddress(slug)), { club: slug, competition })}
          words={competition === 'all' ? undefined : words}
        />
      )}
    </ListPage>
  )
}
