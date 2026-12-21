import { emptyRanking, rankedSeasons, rowOf, seasonRanking } from '#src/fans/fjouwer-ranking'

/**
 * The ranking of a season, and the row of the supporter in it: his points and place for the
 * cards "Je punten" and "Stand". A season without points gives the empty ranking.
 */
export async function ownStanding(season: string, supporterId: number | undefined) {
  const ranking = (await rankedSeasons()).includes(season) ? await seasonRanking(season) : undefined
  const own =
    supporterId === undefined || ranking === undefined
      ? undefined
      : (rowOf(ranking, supporterId) ?? ranking.hidden.get(supporterId))

  return { own, ranking: ranking ?? emptyRanking }
}
