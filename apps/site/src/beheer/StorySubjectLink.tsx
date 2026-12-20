import { Link, Strong, Text } from '@fansite/design-system'

import type { StorySubject } from '../fans/story-subject'

import { storyMatchMoment } from '../fans/story-match'
import { storySubjectName } from '../fans/story-name'

/** What the editors read with a story about a player (#2233), before they decide. */
export function AboutPersonLine({ subject }: { subject: StorySubject }) {
  return subject.kind === 'player' ? (
    <Text>
      <Strong>Over een persoon.</Strong> Let extra op privéleven, gezondheid en beschuldigingen.
    </Text>
  ) : null
}

/** The match or the player of a story, as a link to its public page. */
export function StorySubjectLink({ subject }: { subject: StorySubject }) {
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
