import type { StorySubject } from './story-subject'

import { storyMatchName } from './story-match'

/** The words that name what a story is about: the two clubs, or the name of the player. */
export const storySubjectName = (subject: StorySubject) =>
  subject.kind === 'match' ? storyMatchName(subject.match) : subject.name
