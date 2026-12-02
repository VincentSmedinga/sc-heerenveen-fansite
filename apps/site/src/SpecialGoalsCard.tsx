import type { PublicMatch } from '@fansite/db/queries'

import { Card, DescriptionList, Heading, Text } from '@fansite/design-system'

import { type CompetitionChoice } from './competition'
import { specialGoalsOf } from './matches'
import { BasedOn, imageCredit } from './MatchViews'
import { MultiGoalValue } from './PlayerGoalsCards'

/**
 * The card of the page Spelers with the goals that stand out: the hattricks and doubles of the
 * season with the players who scored them, the penalties out of all our goals, and the own
 * goals for and against. It is built as the card Records of a season: a stacked
 * `DescriptionList` with a pair per part, the name above the value, so a screen reader hears
 * which value belongs to which name.
 * The hattricks and the doubles say "Nog geen" when nobody has any; the penalties and the own
 * goals are numbers, so a zero stays. With only one goal the penalties say in words whether it
 * was one (see `penaltiesText`). Without a goal in a played match the card is a sentence
 * for visitors, with no parts and no button for an image. A season that is over
 * (`seasonOnImage`) says "Geen" for "Nog geen", and its sentence names it. The line under the
 * card says how many matches the numbers are based on.
 */
export function SpecialGoalsCard({
  competition,
  matches,
  seasonOnImage,
}: {
  competition: CompetitionChoice
  matches: PublicMatch[]
  seasonOnImage?: string | undefined
}) {
  const { doubles, goalsFor, hattricks, known, ownGoalsAgainst, ownGoalsFor, penalties, played } = specialGoalsOf(
    matches,
    competition,
  )
  const hasGoals = goalsFor > 0
  const nobody = seasonOnImage === undefined ? 'Nog geen' : 'Geen'

  return (
    <Card
      aria-labelledby="bijzondere-doelpunten"
      shareable={imageCredit(hasGoals, seasonOnImage, matches)}
      surface="soft"
    >
      <Heading anchor id="bijzondere-doelpunten" level={2}>
        Bijzondere doelpunten
      </Heading>
      {hasGoals ? (
        <>
          <DescriptionList stacked>
            <DescriptionList.Item empty={hattricks.length === 0} term="Hattricks">
              <MultiGoalValue nobody={nobody} players={hattricks} />
            </DescriptionList.Item>
            <DescriptionList.Item empty={doubles.length === 0} term="Dubbelslagen">
              <MultiGoalValue nobody={nobody} players={doubles} />
            </DescriptionList.Item>
            <DescriptionList.Item term="Strafschoppen">
              <Text>{penaltiesText(penalties, goalsFor)}</Text>
            </DescriptionList.Item>
            <DescriptionList.Item term="Eigen doelpunten">
              <Text>
                {`${ownGoalsFor} door de tegenstander`}
                {/* The dot is only for the eye; the spaces stay outside, so the parts don't run together. */}{' '}
                <Text aria-hidden="true" as="span">
                  ·
                </Text>{' '}
                {`${ownGoalsAgainst} door ons`}
              </Text>
            </DescriptionList.Item>
          </DescriptionList>
          <BasedOn known={known} played={played} what="de doelpunten" />
        </>
      ) : (
        <Text>
          {seasonOnImage === undefined
            ? 'We hebben nog geen doelpunten van dit seizoen. Kijk straks nog eens.'
            : `Van ${seasonOnImage} kennen we geen doelpunten.`}
        </Text>
      )}
    </Card>
  )
}

/** How many of our goals were penalties. "1 van de 1" reads oddly, so one goal is in words. */
function penaltiesText(penalties: number, goals: number) {
  if (goals === 1) {
    return penalties === 1 ? 'Ons enige doelpunt' : 'Geen'
  }

  return `${penalties} van de ${goals} doelpunten`
}
