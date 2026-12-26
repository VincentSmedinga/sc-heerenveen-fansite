import { Card, DescriptionList, FigureList, Heading, Link, Page, ShowAll, Text } from '@fansite/design-system'
import { formatNumber } from '@fansite/design-system/number'
import { type ReactNode } from 'react'

import type { PlayerAside as PlayerAsideData } from './player-aside'

import { opponentsPath } from './opponents'
import { playerHref } from './player-address'
import { amountOf, restSentence } from './top-places'

/** The ids of the headings that name the cards of the side column. */
export const playerAsideIds = {
  competitions: 'per-competitie',
  facts: 'meer-cijfers',
  opponents: 'vaakst-raak-tegen',
} as const

/**
 * The side column of the page of a player (#1086): the results with him on top (#2474), the
 * goals or matches by competition, the two charts (#1117), the clubs he scored against most
 * (see `TopClubs`),
 * more figures, the stories of fans (#2233) and the credit at the bottom. The goals against us
 * are in the card Tegen ons of the main column (#1545), his first goal in the card Mijlpalen
 * (#2475). A card with nothing to show is left out.
 */
export function PlayerAside({
  aside,
  charts,
  credit,
  record,
  stories,
}: {
  aside: PlayerAsideData
  /** The cards with charts (`PlayerChartsCards`), which come after the competitions. */
  charts?: ReactNode
  credit: ReactNode
  /** The card with the results of his matches, on top. */
  record?: ReactNode
  /** The card Fan ’e tribune (#2233), after the other cards and above the credit. */
  stories?: ReactNode
}) {
  const { assistGiver, competitions, europe, opponents } = aside
  const assistGiverHref = playerHref(assistGiver?.slug)
  const facts = [assistGiver, europe].some((fact) => fact !== undefined)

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
      {opponents.all.length === 0 ? null : (
        <Card aria-labelledby={playerAsideIds.opponents} surface="soft">
          <Heading id={playerAsideIds.opponents} level={2}>
            Vaakst raak tegen
          </Heading>
          <TopClubs clubs={opponents} />
        </Card>
      )}
      {!facts ? null : (
        <Card aria-labelledby={playerAsideIds.facts} surface="soft">
          <Heading id={playerAsideIds.facts} level={2}>
            Meer cijfers
          </Heading>
          <DescriptionList stacked>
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

/**
 * The clubs a player scored against most: a list of the first places, with the other clubs
 * behind a button (#2647). One or two clubs are no ranking, so they are a sentence with links
 * (#2611). When the clubs on the first place are too many for the list, a sentence says how
 * many they are.
 */
function TopClubs({ clubs: { all, left, shown } }: { clubs: PlayerAsideData['opponents'] }) {
  const link = ({ name, slug }: (typeof shown)[number]) => <Link href={`${opponentsPath}/${slug}`}>{name}</Link>
  const [first, second] = all

  if (all.length <= 2 && first !== undefined) {
    return (
      <Text>
        {first.goals} doelpunten tegen {link(first)}
        {second === undefined ? null : (
          <>
            {' '}
            en {second.goals} tegen {link(second)}
          </>
        )}
      </Text>
    )
  }

  return (
    <>
      {shown.length > 0 || left[0] === undefined ? null : (
        <Text>
          {restSentence({
            after: false,
            amount: amountOf(left[0].goals, 'doelpunt', 'doelpunten'),
            count: left.length,
            noun: 'clubs',
          })}
        </Text>
      )}
      <ShowAll moreLabel={`Toon alle ${formatNumber(all.length)} clubs`} shown={shown.length} total={all.length}>
        <FigureList as="ol">
          {all.map((club) => (
            <FigureList.Item figure={club.goals} key={club.slug}>
              {link(club)}
            </FigureList.Item>
          ))}
        </FigureList>
      </ShowAll>
    </>
  )
}
