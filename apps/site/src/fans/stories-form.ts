import { storyMaxLength } from './story-text'

// What the pages of the stories of fans (Fan ’e tribune, #2230) show: the words and the state
// of the form. It imports no database, so the form (a client component) can use it.

export { storyMaxLength }

/** The most times a day a fan sends or changes a story. */
export const storySendsPerDay = 10

/** The pages of the stories of one match start here, under /fans, where the cookie goes. */
export const storiesPath = '/fans/fan-e-tribune/wedstrijden'

/** The form of the story at one match, such as
 * `/fans/fan-e-tribune/wedstrijden/2026-27/<match>`. */
export const storyPath = (seasonSlug: string, matchSlug: string) => `${storiesPath}/${seasonSlug}/${matchSlug}`

/** The page with every story at one match, under the page of that match (#2232). */
export const allStoriesPath = (seasonSlug: string, matchSlug: string) =>
  `/wedstrijden/${seasonSlug}/${matchSlug}/tribune`

/** The pages of the stories of one player start here (#2233). */
export const playerStoriesPath = '/fans/fan-e-tribune/spelers'

/** The form of the story at one player, such as `/fans/fan-e-tribune/spelers/jan-de-vries`. */
export const playerStoryPath = (slug: string) => `${playerStoriesPath}/${slug}`

/** The page with every story at one player, under the page of that player. */
export const allPlayerStoriesPath = (slug: string) => `/spelers/${slug}/tribune`

/** The parameter of the step on the form page: to change or to delete the story. */
export const stepParameter = 'stap'
export const changeStep = 'wijzigen'
export const deleteStep = 'verwijderen'

/** The id of the textarea, which the summary of errors links to. */
export const storyFieldId = 'verhaal'

export const limitMessage = `Je hebt vandaag ${storySendsPerDay} keer iets ingestuurd. Morgen kan het weer.`

/** What the page says after an action, by the value of `?melding=`. */
export const storyNotices = {
  bestond: 'Je had al een verhaal bij deze wedstrijd. Dat staat hieronder.',
  gelijk: 'Je hebt niets veranderd.',
  ingestuurd: 'Ingestuurd. De redactie leest je verhaal eerst.',
  verwijderd: 'Je verhaal is verwijderd.',
} as const

export type StoryNotice = keyof typeof storyNotices

/** The words of a notice for a story at a match or at a player. */
export const storyNoticeText = (notice: StoryNotice, kind: 'match' | 'player') =>
  notice === 'bestond' && kind === 'player'
    ? 'Je had al een verhaal bij deze speler. Dat staat hieronder.'
    : storyNotices[notice]

/** The notice of `?melding=`, or nothing for another value. */
export function storyNoticeOf(value: unknown): StoryNotice | undefined {
  return typeof value === 'string' && Object.hasOwn(storyNotices, value) ? (value as StoryNotice) : undefined
}

/** What a fan reads with a story about a player whose page does not exist (issue 2420). */
export const noPlayerPageText = 'Deze speler heeft nu geen pagina op de site. Je verhaal is daarom niet te zien.'

/** How a story stands, in words: the colour of the tag only adds to them. */
export const storyStates = {
  approved: { label: 'Staat op de site', tone: 'open' },
  rejected: { label: 'Niet geplaatst', tone: 'closed' },
  waiting: { label: 'Wacht op de redactie', tone: 'todo' },
} as const

/** What the form shows after a submit that stored nothing: the text stays. */
export type StoryFormState = { error?: string; failure?: 'limited'; value?: string }

export const emptyStoryFormState: StoryFormState = {}

const dateFormat = new Intl.DateTimeFormat('nl-NL', {
  day: 'numeric',
  month: 'long',
  timeZone: 'Europe/Amsterdam',
  year: 'numeric',
})

/** The day a story was last sent, in Dutch time: "20 december 2026". */
export const storyDay = (moment: Date) => dateFormat.format(moment)
