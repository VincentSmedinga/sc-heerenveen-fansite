'use server'

import { editorRoles } from '@fansite/db/schema'
import { redirect } from 'next/navigation'

import {
  decideStory,
  isHiddenStory,
  type StoryDecision,
  type StoryView,
  storyViewOf,
  storyViews,
  viewOfStatus,
} from '#src/beheer/fan-stories'
import { parseItemId } from '#src/beheer/items'
import { requireRole } from '#src/beheer/require-role'
import { getDatabase } from '#src/database'

import { type DecisionNotice, tribuneViewPath } from './paths'

// The buttons of the screen of the fans' stories. The page binds the view, the number of the
// story and what stands for its text to each (`approveStory.bind(null, …)`), which Next.js
// keeps encrypted in the form. They are input from outside all the same, so each is checked
// again. A decision ends on the view the editor was on, with a notice: it works without
// JavaScript. A text that the fan changed meanwhile ends on the view that holds the story now.

export async function approveStory(view: StoryView, storyId: number, version: string) {
  await decide('approve', 'goedgekeurd', view, storyId, version)
}

export async function rejectStory(view: StoryView, storyId: number, version: string) {
  await decide('reject', 'afgewezen', view, storyId, version)
}

export async function removeStory(view: StoryView, storyId: number, version: string) {
  await decide('remove', 'gehaald', view, storyId, version)
}

async function decide(
  decision: StoryDecision,
  notice: DecisionNotice,
  view: StoryView,
  storyId: number,
  version: string,
) {
  const { userId } = await requireRole(...editorRoles)
  const id = parseItemId(storyId)
  const back = storyViewOf(view)

  if (id === undefined) {
    redirect(tribuneViewPath(back, { melding: 'weg' }))
  }

  const result = await decideStory(getDatabase().db, userId, {
    decision,
    id,
    seen: storyViews[back],
    version: String(version),
  })

  if (result.answer === 'changed') {
    redirect(tribuneViewPath(viewOfStatus[result.status], { gewijzigd: id }))
  }

  const hidden = notice === 'goedgekeurd' && result.answer === 'done' && (await isHiddenStory(getDatabase().db, id))
  const melding = hidden ? 'goedgekeurd-zonder-pagina' : notice

  redirect(tribuneViewPath(back, { melding: result.answer === 'gone' ? 'weg' : melding, verhaal: id }))
}
