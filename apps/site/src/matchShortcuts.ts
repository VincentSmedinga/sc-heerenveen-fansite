import type { Competition } from '@fansite/db/schema'

/** The name and the anchor of the card with how often each score was played, on Resultaten. */
export const scoreCountsCard = { id: 'uitslagen-geteld', name: 'Uitslagen geteld' } as const

/**
 * The links in the bar under the header of /wedstrijden: each goes to the heading of a card, in
 * the order the cards have on a narrow screen. The ids are those of the headings in
 * app/wedstrijden/matches-page.tsx (a test checks it). The cards with figures are on the theme
 * pages, which make their bar from their own cards (page-cards.tsx).
 */
export const matchShortcuts = [
  { href: '#programma', label: 'Programma' },
  { href: '#uitslagen', label: 'Uitslagen' },
  { href: '#stand', label: 'Stand' },
] as const

/**
 * The name and the anchor of the card with the league table: Stand for the current season, and
 * Eindstand for a season that is over, where the table is the final one.
 */
export const standingsCardOf = (current: boolean) =>
  current ? ({ id: 'stand', name: 'Stand' } as const) : ({ id: 'eindstand', name: 'Eindstand' } as const)

/**
 * The name and the anchor of the card with our results against every club of the league, under
 * the table (see `standoutRowsOf`).
 */
export const standoutResultsCard = { id: 'opvallende-uitslagen', name: 'Opvallende uitslagen' } as const

/**
 * The name and the anchor of the card with the results per head coach, on Historie.
 */
export const coachResultsCard = { id: 'resultaten-per-hoofdtrainer', name: 'Resultaten per hoofdtrainer' } as const

/**
 * The name and the anchor of the card with the round numbers of matches, wins and goals in the
 * Eredivisie, on Records.
 */
export const milestonesCard = { id: 'mijlpalen', name: 'Mijlpalen' } as const

/**
 * The name and the anchor of the card with the biggest and the most remarkable matches: of all
 * seasons on Records, of one season on Verloop.
 */
export const extremesCard = { id: 'uitschieters', name: 'Uitschieters' } as const

/** The name and the anchor of the card with the longest series, on Records. */
export const recordStreaksCard = { id: 'reeksen', name: 'Reeksen' } as const

/**
 * The name and the anchor of the card with the goal scorers, on Doelpunten of Spelers, of a
 * season and of all seasons.
 */
export const scorersCard = { id: 'doelpuntenmakers', name: 'Doelpuntenmakers' } as const

/** The name and the anchor of the card with our place after each round, on Verloop. */
export const placePerRoundCard = { id: 'verloop-op-de-ranglijst', name: 'Verloop op de ranglijst' } as const

/**
 * The name and the anchor of the card with our place in every season, a chart on Historie.
 */
export const seasonBySeasonCard = { id: 'onze-plek-per-seizoen', name: 'Onze plek per seizoen' } as const

/** The name and the anchor of the card with every season in a table, on Historie. */
export const seasonsCard = { id: 'seizoenen-in-cijfers', name: 'Seizoenen in cijfers' } as const

/** The name and the anchor of the card with our results per competition, on Historie. */
export const competitionTallyCard = { id: 'per-competitie', name: 'Per competitie' } as const

/** The name and the anchor of the card with our European matches per country, on Europa. */
export const europeByCountryCard = { id: 'europa-per-land', name: 'Europa per land' } as const

/**
 * The name and the anchor of the card that says per season how far we got, on Beker and on
 * Europa: the page says which tournament it is (#1944).
 */
export const bySeasonCard = { id: 'per-seizoen', name: 'Per seizoen' } as const

/** The same for the card that counts the seasons per last round of the cup on Beker (#1939). */
export const cupRoundsCard = { id: 'hoe-ver-we-kwamen', name: 'Hoe ver we kwamen' } as const

/** The same for the card that counts the clubs that put us out of the cup on Beker (#1944). */
export const cupEliminatedByCard = { id: 'uitgeschakeld-door', name: 'Uitgeschakeld door' } as const

/** The same for the card that counts how our cup matches ended on Beker (#2020). */
export const cupEndingsCard = { id: 'verlenging-en-strafschoppen', name: 'Verlenging en strafschoppen' } as const

/** The name and the anchor of the card with the referees of our Dutch matches, on Rondom. */
export const refereesCard = { id: 'scheidsrechters-in-nederland', name: 'Scheidsrechters in Nederland' } as const

/** The same for the card with the referees of our European matches, on Rondom. */
export const europeanRefereesCard = { id: 'scheidsrechters-in-europa', name: 'Scheidsrechters in Europa' } as const

/** The name and the anchor of the card with the stadiums where we played away, on Rondom. */
export const stadiumsCard = { id: 'stadions', name: 'Stadions' } as const

/** The name and the anchor of the card with our penalties for and against, on Doelpunten. */
export const penaltiesCard = { id: 'strafschoppen', name: 'Strafschoppen' } as const

type Shortcut = { href: string; label: string }

const resultsCards: Record<Competition, { id: string; name: string }> = {
  'Champions League': { id: 'uitslagen-champions-league', name: 'Champions League' },
  'Eerste divisie': { id: 'uitslagen-eerste-divisie', name: 'Eerste divisie' },
  Eredivisie: { id: 'uitslagen', name: 'Eredivisie' },
  'Europacup II': { id: 'uitslagen-europacup-ii', name: 'Europacup II' },
  'Europa League': { id: 'uitslagen-europa-league', name: 'Europa League' },
  'Intertoto Cup': { id: 'uitslagen-intertoto-cup', name: 'Intertoto Cup' },
  'Johan Cruijff Schaal': { id: 'uitslagen-johan-cruijff-schaal', name: 'Johan Cruijff Schaal' },
  'KNVB Beker': { id: 'uitslagen-knvb-beker', name: 'KNVB Beker' },
  Nacompetitie: { id: 'uitslagen-nacompetitie', name: 'Nacompetitie' },
  'Play-offs Champions League': { id: 'uitslagen-play-offs-champions-league', name: 'Play-offs Champions League' },
  'Play-offs Conference League': { id: 'uitslagen-play-offs', name: 'Play-offs Conference League' },
  'Play-offs Europa League': { id: 'uitslagen-play-offs-europa-league', name: 'Play-offs Europa League' },
  'Play-offs UEFA Cup': { id: 'uitslagen-play-offs-uefa-cup', name: 'Play-offs UEFA Cup' },
  'UEFA Cup': { id: 'uitslagen-uefa-cup', name: 'UEFA Cup' },
}

/**
 * The name and the anchor of the card with the results of one competition. The card of the
 * Eredivisie keeps the anchor `uitslagen` of the one card the page had, so an old link still
 * lands on it.
 */
export const resultsCardOf = (competition: Competition) => resultsCards[competition]

/**
 * The cards with results a page has, in the order they are on it: a card for each competition
 * with a result, and the one card Uitslagen for a season without a result, which holds the
 * sentence that says so. The current season and a season that is over work the same.
 */
export const resultsCardsOf = (withResults: readonly Competition[]) =>
  withResults.length === 0 ? [{ id: 'uitslagen', name: 'Uitslagen' }] : withResults.map(resultsCardOf)

/**
 * The name and the anchor of the card with the head coaches of a season: Hoofdtrainer for one,
 * Hoofdtrainers for more. The anchor is the same for both, so a link to it keeps working when
 * a season gets a second coach.
 */
export const coachesCardOf = (coachCount: number) =>
  ({ id: 'hoofdtrainer', name: coachCount === 1 ? 'Hoofdtrainer' : 'Hoofdtrainers' }) as const

/**
 * The links of the bar for the page of a season, in the order of the cards in the source, which
 * is the order on a narrow screen. The current season has Programma first, then a link for each
 * card with results (`withResults` are the competitions that have one, see `resultsCardsOf`),
 * then Stand, Opvallende uitslagen when the season has that card (`standout`), and after them
 * the card with the head coaches when the season has a coach in the table (`coachCount` above
 * 0). A season that is over has Eindstand first, then those cards, and then the results.
 */
export const matchShortcutsOf = (
  current: boolean,
  coachCount = 0,
  withResults: readonly Competition[] = [],
  standout = false,
): Shortcut[] => {
  const standings = standingsCardOf(current)
  const coaches = coachesCardOf(coachCount)
  const links: Shortcut[] = [{ href: `#${standings.id}`, label: standings.name }]

  if (standout) {
    links.push({ href: `#${standoutResultsCard.id}`, label: standoutResultsCard.name })
  }

  if (coachCount > 0) {
    links.push({ href: `#${coaches.id}`, label: coaches.name })
  }

  const results = resultsCardsOf(withResults).map(({ id, name }) => ({ href: `#${id}`, label: name }))

  return current ? [{ href: '#programma', label: 'Programma' }, ...results, ...links] : [...links, ...results]
}
