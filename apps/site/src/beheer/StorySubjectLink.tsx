import { Link, Strong, Text } from '@fansite/design-system'

import type { StorySubject } from '../fans/story-subject'

import { storyMatchMoment } from '../fans/story-match'
import { isAboutPlayerWithoutPage, storySubjectName } from '../fans/story-name'

/** What the editors read with a story about a player (#2233), before they decide. */
export function AboutPersonLine({ subject }: { subject: StorySubject }) {
  return subject.kind === 'player' ? (
    <>
      <Text>
        <Strong>Over een persoon.</Strong> Let extra op privéleven, gezondheid en beschuldigingen.
      </Text>
      {isAboutPlayerWithoutPage(subject) ? (
        <Text>Deze speler heeft geen pagina op de site. Het verhaal is daarom niet te zien.</Text>
      ) : null}
    </>
  ) : null
}

/** The match or the player of a story, as a link to its public page, when it has one. */
export function StorySubjectLink({ subject }: { subject: StorySubject }) {
  if (subject.publicPath === undefined) {
    return storySubjectName(subject)
  }

  return (
    <Link href={subject.publicPath}>
      {storySubjectName(subject)}
      {/* The same clubs meet more often: the name says which match. */}
      {subject.kind === 'match' ? (
        <Text as="span" className="hf-visually-hidden">{`, ${storyMatchMoment(subject.match)}`}</Text>
      ) : null}
    </Link>
  )
}
