import { Card, DescriptionList, FigureList, Heading, Link, Page, ShowAll, Text } from '@fansite/design-system'
import { formatNumber } from '@fansite/design-system/number'
import { type ReactNode } from 'react'

import type { PlayerAside as PlayerAsideData } from './player-aside'

import { DataLine, whateverChosen } from './DataLine'
import { opponentsPath } from './opponents'
import { playerHref } from './player-address'
import { amountOf, restSentence } from './top-places'

/** The ids of the headings that name the cards of the side column. */
export const playerAsideIds = {
  cleanSheetOpponents: 'vaakst-de-nul-tegen',
  competitions: 'per-competitie',
  facts: 'meer-cijfers',
  opponents: 'vaakst-raak-tegen',
} as const

/** The words of the two cards that count his goals or, for #2796, the clean sheets. */
const countedCards = {
  cleanSheets: {
    competitions: 'De nul per competitie',
    opponents: 'Vaakst de nul tegen',
    opponentsId: playerAsideIds.cleanSheetOpponents,
  },
  goals: {
    competitions: 'Doelpunten per competitie',
    opponents: 'Vaakst raak tegen',
    opponentsId: playerAsideIds.opponents,
  },
} as const

/** The sentence about the line-ups we lack, under a card that counts from them. */
const missingLineups = (seasons: string | undefined, what: string) =>
  seasons !== undefined &&
  `Van ${seasons} hebben we niet alle opstellingen. ${what} alleen de opstellingen die we hebben.`

/**
 * The side column of the page of a player (#1086): the results with him on top (#2474), the
 * two charts (#1117), the clubs he scored against most (see `TopClubs`) and the goals by
 * competition, or for a goalkeeper and a defender the clean sheets in both (#2796), more
 * figures, the stories of fans (#2233) and the credit at the bottom. The goals against us are
 * in the card Tegen ons of the main column (#1545), his first goal in the card Mijlpalen
 * (#2475). A card with nothing to show is left out.
 */
export function PlayerAside({
  aside,
  charts,
  credit,
  hasChoice = false,
  record,
  stories,
}: {
  aside: PlayerAsideData
  /** The cards with charts (`PlayerChartsCards`), which come after the results. */
  charts?: ReactNode
  credit: ReactNode
  /** Whether the page has a choice of competition, which these cards do not follow. */
  hasChoice?: boolean
  /** The card with the results of his matches, on top. */
  record?: ReactNode
  /** The card Fan ’e tribune (#2233), after the other cards and above the credit. */
  stories?: ReactNode
}) {
  const { assistGiver, competitions, europe, opponents } = aside
  const cleanSheets = aside.counts === 'cleanSheets'
  const words = countedCards[aside.counts]
  const counts = hasChoice ? whateverChosen('alle competities') : []
  const assistGiverHref = playerHref(assistGiver?.slug)
  const facts = [assistGiver, europe].some((fact) => fact !== undefined)

  return (
    <Page.Section
      area="side"
      aria-label={stories ? 'Meer cijfers en verhalen over deze speler' : 'Meer cijfers over deze speler'}
    >
      {record}
      {charts}
      {opponents.all.length === 0 ? null : (
        <Card aria-labelledby={words.opponentsId} surface="soft">
          <Heading id={words.opponentsId} level={2}>
            {words.opponents}
          </Heading>
          <TopClubs clubs={opponents} counts={aside.counts} />
          <DataLine limits={counts} missing={[missingLineups(opponents.missing, 'De nul telt')]} />
        </Card>
      )}
      {competitions === undefined ? null : (
        <Card aria-labelledby={playerAsideIds.competitions} surface="soft">
          <Heading id={playerAsideIds.competitions} level={2}>
            {words.competitions}
          </Heading>
          <FigureList>
            {competitions.rows.map(({ competition, count, matches }) => (
              // Two numbers in a row: a screen reader hears which is which (#2016).
              <FigureList.Item
                detail={matches === 0 ? undefined : matches === 1 ? '1 wedstrijd' : `${matches} wedstrijden`}
                figure={
                  <>
                    {count}
                    <Text as="span" className="hf-visually-hidden">
                      {cleanSheets ? ' keer de nul' : count === 1 ? ' doelpunt' : ' doelpunten'}
                    </Text>
                  </>
                }
                key={competition}
              >
                {competition}
              </FigureList.Item>
            ))}
          </FigureList>
          <DataLine
            limits={counts}
            missing={[missingLineups(competitions.missing, cleanSheets ? 'De nul telt' : 'De wedstrijden tellen')]}
          />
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
          <DataLine limits={counts} />
        </Card>
      )}
      {stories}
      {credit}
    </Page.Section>
  )
}

/**
 * The clubs a player scored against most, or kept the most clean sheets against: a list of the
 * first places, with the other clubs behind a button (#2647). One or two clubs are no ranking,
 * so they are a sentence with links (#2611). While the list is closed, a sentence says how many
 * clubs a large group on a shared place has.
 */
function TopClubs({
  clubs: { all, left, shown },
  counts,
}: {
  clubs: PlayerAsideData['opponents']
  counts: PlayerAsideData['counts']
}) {
  const link = ({ name, slug }: (typeof shown)[number]) => <Link href={`${opponentsPath}/${slug}`}>{name}</Link>
  const [first, second] = all

  if (all.length <= 2 && first !== undefined) {
    return (
      <Text>
        {first.count} {counts === 'cleanSheets' ? 'keer de nul' : 'doelpunten'} tegen {link(first)}
        {second === undefined ? null : (
          <>
            {' '}
            en {second.count}
            {counts === 'cleanSheets' ? ' keer' : ''} tegen {link(second)}
          </>
        )}
      </Text>
    )
  }

  return (
    <ShowAll
      closedNote={
        left[0] === undefined
          ? undefined
          : restSentence({
              after: shown.length > 0,
              amount:
                counts === 'cleanSheets'
                  ? `elk ${formatNumber(left[0].count)} keer de nul`
                  : amountOf(left[0].count, 'doelpunt', 'doelpunten'),
              count: left.length,
              noun: 'clubs',
            })
      }
      moreLabel={`Toon alle ${formatNumber(all.length)} clubs`}
      shown={shown.length}
      total={all.length}
    >
      <FigureList as="ol">
        {all.map((club) => (
          <FigureList.Item figure={club.count} key={club.slug}>
            {link(club)}
          </FigureList.Item>
        ))}
      </FigureList>
    </ShowAll>
  )
}
