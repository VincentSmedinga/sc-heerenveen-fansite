import {
  Card,
  DescriptionList,
  Heading,
  type HeadingLevel,
  MatchHeader,
  type MatchHeaderFact,
  MatchPenaltySeries,
  MatchPitch,
  MatchScoreBar,
  MatchSubstitutes,
  MatchTimeline,
  Strong,
  Text,
} from '@fansite/design-system'
import { homeFirst } from '@fansite/design-system/score'

import { buildMatchPage, type BuiltMatchPage, type MatchPageData, ourClub } from './match-page'
import { MatchQuotesCard } from './MatchQuotesCard'
import { type PageCardLink } from './page-cards'

// The page of a match as the design has it, made from plain data (`MatchPageData`), so the page
// of a match and the preview in the admin (#851) show the same thing. The header comes first,
// in a card of its own: the title for a screen reader, the clubs with the result and the
// scorers, the line with the day and the competition above them, and the score bar. The cards
// come after it: the line-up on the pitch with the substitutes, the course of the match in the
// halves, and the shoot-out when there was one. The page places the parts: the header at the
// top of the page, the line-up and the course in one column, and the facts and figures in the
// other. The preview puts them all under each other.
//
// As a preview in a page that has its own `h1` and its own anchors, the headings stand one
// level lower, there is no `h1` and no heading is an anchor: a heading that links to itself
// would compete with those of the page.

/** The properties of the parts of the page. */
type PartProps = {
  data: MatchPageData
  /** Whether the page is shown as a preview in another page. */
  preview?: boolean
}

/** A heading level of the page, one lower in a preview. The deepest level stays the deepest. */
const levelOf = (level: Exclude<HeadingLevel, 1>, preview: boolean): Exclude<HeadingLevel, 1> =>
  preview && level < 4 ? ((level + 1) as Exclude<HeadingLevel, 1>) : level

/**
 * The cards of `MatchPageView` as a preview, with the anchor on each heading and the name of
 * its link in the bar "Op deze pagina:". The header has no heading, so it has no link.
 */
export const previewCardsOf = (data: MatchPageData): PageCardLink[] => [
  { id: 'voorbeeld-opstelling', label: 'Opstelling' },
  { id: 'voorbeeld-verloop', label: 'Verloop' },
  ...(buildMatchPage(data).series.length === 0 ? [] : [{ id: 'voorbeeld-strafschoppenserie', label: 'Strafschoppen' }]),
  ...(data.quotes === undefined ? [] : [{ id: 'voorbeeld-citaten', label: 'Van het forum' }]),
  ...(data.facts.length === 0 ? [] : [{ id: 'voorbeeld-gegevens', label: 'Gegevens' }]),
]

/**
 * The card Verloop and, with a shoot-out, the card Strafschoppenserie under it. A match whose
 * result of a series is known but not its kicks has no card for them: the header has the line.
 */
export function MatchCourseCards({ data, preview = false }: PartProps) {
  const built = buildMatchPage(data)
  const card = levelOf(2, preview)
  const below = levelOf(3, preview)

  return (
    <>
      <Card aria-labelledby={preview ? 'voorbeeld-verloop' : 'verloop'}>
        {preview ? (
          <Heading id="voorbeeld-verloop" level={card}>
            Verloop
          </Heading>
        ) : (
          <Heading anchor id="verloop" level={2}>
            Verloop
          </Heading>
        )}
        {built.events.length === 0 ? (
          <Text>In deze wedstrijd is niets gebeurd wat we bijhouden.</Text>
        ) : (
          <MatchTimeline events={built.events} extraTime={data.extraTime} headingLevel={below} />
        )}
      </Card>
      {built.series.length === 0 ? null : (
        <Card as="div">
          <MatchPenaltySeries
            headingId={preview ? 'voorbeeld-strafschoppenserie' : 'strafschoppenserie'}
            headingLevel={card}
            home={data.home}
            opponent={data.opponent}
            rounds={built.series}
          />
        </Card>
      )}
    </>
  )
}

/** The card Gegevens: the stadium, the crowd and the referee. Without any there is no card. */
export function MatchFactsCard({ facts, preview = false }: { facts: readonly MatchHeaderFact[]; preview?: boolean }) {
  if (facts.length === 0) {
    return null
  }

  return (
    <Card aria-labelledby={preview ? 'voorbeeld-gegevens' : 'gegevens'}>
      {preview ? (
        <Heading id="voorbeeld-gegevens" level={levelOf(2, preview)}>
          Gegevens
        </Heading>
      ) : (
        <Heading anchor id="gegevens" level={2}>
          Gegevens
        </Heading>
      )}
      <DescriptionList stacked>
        {facts.map((fact) => (
          <DescriptionList.Item key={fact.label} term={fact.label}>
            {fact.value}
          </DescriptionList.Item>
        ))}
      </DescriptionList>
    </Card>
  )
}

/**
 * The card Opstelling: the pitch, the explanation of the marks, the list of a team that is not
 * on the pitch and the substitutes. A team that is not complete has no line-up and no
 * substitutes on the page: one sentence says so. The notes about what we know are in a `span`
 * with `data-nosnippet`, so that a search engine doesn't make them the text of its result
 * (#2898); Google reads it on a `span`, not on a `p`.
 */
export function MatchLineupCard({ data, preview = false }: PartProps) {
  const built = buildMatchPage(data)
  const card = levelOf(2, preview)
  const below = levelOf(3, preview)

  return (
    <Card aria-labelledby={preview ? 'voorbeeld-opstelling' : 'opstelling'}>
      <MatchPitch
        extraTime={data.extraTime}
        heading={
          preview ? (
            <Heading id="voorbeeld-opstelling" level={card}>
              Opstelling
            </Heading>
          ) : (
            <Heading anchor id="opstelling" level={2}>
              Opstelling
            </Heading>
          )
        }
        headingLevel={below}
        note={
          data.formationOursDerived ? (
            <Text>
              <Text as="span" data-nosnippet>
                De formatie is afgeleid uit de linie van de spelers en kan afwijken van wat er is gespeeld.
              </Text>
            </Text>
          ) : null
        }
        opponent={built.pitch.opponent}
        ours={built.pitch.ours}
        uitblinkerAmongSubstitutes={built.substitutes.ours.some((substitute) => substitute.uitblinker === true)}
      >
        <Substitutes built={built} data={data} headingLevel={below} />
      </MatchPitch>
      {data.opponentComplete ? null : (
        <Text>
          <Text as="span" data-nosnippet>{`De opstelling van ${data.opponent} hebben we niet.`}</Text>
        </Text>
      )}
    </Card>
  )
}

/**
 * The header of the page of a match, in a card: the `h1` (visually hidden, since the clubs and
 * the result are what the eye sees), the line with the day, the competition and the round,
 * the clubs with the result and the scorers, and
 * the score bar "Wedstrijdverloop". Without extra time the page is as it was. A preview has no
 * `h1`, since the page it is in has one.
 */
export function MatchPageHeader({ data, preview = false, titleId = 'titel' }: PartProps & { titleId?: string }) {
  const built = buildMatchPage(data)

  return (
    <>
      {data.complete ? null : <MatchPageNotice />}
      <Card {...(preview ? { as: 'div' as const } : { 'aria-labelledby': titleId })}>
        {preview ? null : (
          <Heading className="hf-visually-hidden" id={titleId} level={1}>
            {matchPageTitle(data)}
          </Heading>
        )}
        <MatchHeader
          {...(data.afterNinety === null
            ? {}
            : { afterNinetyAgainst: data.afterNinety.against, afterNinetyFor: data.afterNinety.for })}
          {...(data.penalties === null
            ? {}
            : { penaltiesAgainst: data.penalties.against, penaltiesFor: data.penalties.for })}
          {...(data.phase === undefined ? {} : { phase: data.phase })}
          extraTime={data.extraTime}
          {...(data.meta === undefined ? {} : { meta: data.meta })}
          goalsAgainst={data.goalsAgainst}
          goalsFor={data.goalsFor}
          home={data.home}
          opponent={data.opponent}
          scorersAgainst={built.scorersAgainst}
          scorersFor={built.scorersFor}
        />
        {built.scoreBarAgrees ? (
          <MatchScoreBar
            extraTime={data.extraTime}
            goals={built.scoreBar}
            headingLevel={levelOf(2, preview)}
            home={data.home}
            opponent={data.opponent}
          />
        ) : null}
      </Card>
    </>
  )
}

/**
 * The notice at the top of a page whose record is not complete: in words, not in colour or an
 * icon alone, and not a `status` that a screen reader announces, since it is there from the
 * start. It goes when the record is `klaar`.
 */
function MatchPageNotice() {
  return (
    <Card as="div" surface="warm">
      <Text>
        <Strong>We vullen de gegevens van deze wedstrijd nog aan.</Strong> De opstelling, de wissels of de
        gebeurtenissen kunnen nog ontbreken of veranderen.
      </Text>
    </Card>
  )
}

/** The title of the page: the clubs, the home club first. */
export const matchPageTitle = ({ home, opponent }: Pick<MatchPageData, 'home' | 'opponent'>) =>
  homeFirst(home, ourClub, opponent).join(' – ')

/**
 * The whole page of a match: the header and the cards, for a place that has no page layout. The
 * card of the quotes of forum members is there when the data has quotes: the page of a match
 * puts it with the cards of the fans itself.
 */
export function MatchPageView({ data, preview = false }: PartProps) {
  return (
    <>
      <MatchPageHeader data={data} preview={preview} />
      <MatchLineupCard data={data} preview={preview} />
      <MatchCourseCards data={data} preview={preview} />
      {data.quotes === undefined ? null : <MatchQuotesCard data={data.quotes} preview={preview} />}
      <MatchFactsCard facts={data.facts} preview={preview} />
    </>
  )
}

/** The substitutes of the teams, the home club first. */
function Substitutes({
  built,
  data,
  headingLevel,
}: {
  built: BuiltMatchPage
  data: MatchPageData
  headingLevel: Exclude<HeadingLevel, 1>
}) {
  const { opponent, ours } = built.substitutes
  const our = (
    <MatchSubstitutes
      bench={built.bench.ours}
      benchUnknown={data.benchUnknown}
      extraTime={data.extraTime}
      headingLevel={headingLevel}
      ours
      substitutes={ours}
      team={ourClub}
    />
  )
  const their =
    opponent === undefined ? null : (
      <MatchSubstitutes
        bench={built.bench.opponent}
        colour={data.opponentColour ?? undefined}
        extraTime={data.extraTime}
        headingLevel={headingLevel}
        ours={false}
        substitutes={opponent}
        team={data.opponent}
      />
    )

  const [first, second] = homeFirst(data.home, our, their)

  return (
    <MatchSubstitutes.Group>
      {first}
      {second}
    </MatchSubstitutes.Group>
  )
}
