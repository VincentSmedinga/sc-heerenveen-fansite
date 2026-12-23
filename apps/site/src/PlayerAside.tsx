import { Card, DescriptionList, FigureList, Heading, Link, Page, Text } from '@fansite/design-system'
import { homeFirst } from '@fansite/design-system/score'
import { type ReactNode } from 'react'

import type { PlayerAside as PlayerAsideData } from './player-aside'
import type { CareerMatch } from './player-seasons'

import { opponentsPath } from './opponents'
import { playerHref } from './player-address'
import { dayText } from './player-career'

/** The ids of the headings that name the cards of the side column. */
export const playerAsideIds = {
  competitions: 'per-competitie',
  facts: 'meer-cijfers',
  opponents: 'vaakst-raak-tegen',
} as const

/**
 * The side column of the page of a player (#1086): the results with him on top (#2474), the
 * goals or matches by competition, the two charts (#1117), the clubs he scored against most,
 * more figures, the stories of fans (#2233) and the credit at the bottom. The goals against us
 * are in the card Tegen ons of the main column (#1545). A card with nothing to show is left
 * out. `matchHref` gives the page of a match, or `undefined` for a match that has none, which
 * is then plain text.
 */
export function PlayerAside({
  aside,
  charts,
  credit,
  matchHref,
  record,
  stories,
}: {
  aside: PlayerAsideData
  /** The cards with charts (`PlayerChartsCards`), which come after the competitions. */
  charts?: ReactNode
  credit: ReactNode
  matchHref: (match: CareerMatch) => string | undefined
  /** The card with the results of his matches, on top. */
  record?: ReactNode
  /** The card Fan ’e tribune (#2233), after the other cards and above the credit. */
  stories?: ReactNode
}) {
  const { assistGiver, competitions, europe, firstGoal, opponents } = aside
  const assistGiverHref = playerHref(assistGiver?.slug)
  const firstHref = firstGoal === undefined ? undefined : matchHref(firstGoal.match)
  const facts = [firstGoal, assistGiver, europe].some((fact) => fact !== undefined)

  return (
    <Page.Section
      area="side"
      aria-label={stories ? 'Meer cijfers en verhalen over deze speler' : 'Meer cijfers over deze speler'}
    >
      {record}
      {competitions === undefined ? null : (
        <Card aria-labelledby={playerAsideIds.competitions} surface="soft">
          <Heading id={playerAsideIds.competitions} level={2}>
            {competitions.title}
          </Heading>
          <FigureList>
            {competitions.rows.map(({ competition, count, matches }) =>
              matches === undefined ? (
                <FigureList.Item figure={count} key={competition}>
                  {competition}
                </FigureList.Item>
              ) : (
                // Two numbers in a row: a screen reader hears which is which (#2016).
                <FigureList.Item
                  detail={matches === 0 ? undefined : matches === 1 ? '1 wedstrijd' : `${matches} wedstrijden`}
                  figure={
                    <>
                      {count}
                      <Text as="span" className="hf-visually-hidden">
                        {count === 1 ? ' doelpunt' : ' doelpunten'}
                      </Text>
                    </>
                  }
                  key={competition}
                >
                  {competition}
                </FigureList.Item>
              ),
            )}
          </FigureList>
          {competitions.missing === undefined ? null : (
            <Text appearance="meta">
              {`Van ${competitions.missing} hebben we niet alle opstellingen. De wedstrijden tellen alleen de opstellingen die we hebben.`}
            </Text>
          )}
        </Card>
      )}
      {charts}
      {opponents.length === 0 ? null : (
        <Card aria-labelledby={playerAsideIds.opponents} surface="soft">
          <Heading id={playerAsideIds.opponents} level={2}>
            Vaakst raak tegen
          </Heading>
          <FigureList as="ol">
            {opponents.map(({ goals, name, slug }) => (
              <FigureList.Item figure={goals} key={slug}>
                <Link href={`${opponentsPath}/${slug}`}>{name}</Link>
              </FigureList.Item>
            ))}
          </FigureList>
        </Card>
      )}
      {!facts ? null : (
        <Card aria-labelledby={playerAsideIds.facts} surface="soft">
          <Heading id={playerAsideIds.facts} level={2}>
            Meer cijfers
          </Heading>
          <DescriptionList stacked>
            {firstGoal === undefined ? null : (
              <DescriptionList.Item term="Eerste doelpunt voor ons">
                {dayText(firstGoal.match.matchDate)}, {venueWords(firstGoal.match)}{' '}
                {firstHref === undefined ? (
                  scoreLine(firstGoal.match)
                ) : (
                  <Link href={firstHref}>{scoreLine(firstGoal.match)}</Link>
                )}
              </DescriptionList.Item>
            )}
            {assistGiver === undefined ? null : (
              <DescriptionList.Item term="Vaakst bediend door">
                {assistGiverHref === undefined ? (
                  assistGiver.name
                ) : (
                  <Link href={assistGiverHref}>{assistGiver.name}</Link>
                )}
                , {assistGiver.assists} assists
              </DescriptionList.Item>
            )}
            {europe === undefined ? null : (
              <DescriptionList.Item term="Europese wedstrijden">
                {europe.matches}
                {europe.championsLeague === 0 ? '' : `, waarvan ${europe.championsLeague} in de Champions League`}
                {europe.partial ? ' (volgens de opstellingen die we hebben)' : ''}
              </DescriptionList.Item>
            )}
          </DescriptionList>
        </Card>
      )}
      {stories}
      {credit}
    </Page.Section>
  )
}

/** "thuis tegen", "uit bij" or "op neutraal terrein tegen", before the opponent. */
const venueWords = ({ home, neutral }: Pick<CareerMatch, 'home' | 'neutral'>) =>
  neutral ? 'op neutraal terrein tegen' : home ? 'thuis tegen' : 'uit bij'

/** The opponent with the score, the home club first: `Stormvogels Telstar (1–3)`. */
function scoreLine({ goalsAgainst, goalsFor, home, opponent }: CareerMatch) {
  return `${opponent} (${homeFirst(home, goalsFor, goalsAgainst).join('–')})`
}
