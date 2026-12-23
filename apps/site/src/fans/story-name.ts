import type { StorySubject } from './story-subject'

import { storyMatchName } from './story-match'

/** The words that name what a story is about: the two clubs, or the name of the player. */
export const storySubjectName = (subject: StorySubject) =>
  subject.kind === 'match' ? storyMatchName(subject.match) : subject.name

/** Whether the story is about a player whose page does not exist (issue 2420). */
export const isAboutPlayerWithoutPage = (subject: StorySubject) =>
  subject.kind === 'player' && subject.publicPath === undefined
