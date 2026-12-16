'use server'

import { editorRoles } from '@fansite/db/schema'
import { redirect } from 'next/navigation'

import { otherReasonKey, parseHideReason } from '#src/beheer/hide-reasons'
import { parseItemId, parsePage, parseSearch } from '#src/beheer/items'
import { requireRole } from '#src/beheer/require-role'
import { approveStory, hideStory, showStory, unapproveStory } from '#src/beheer/stories'
import { getDatabase } from '#src/database'

import { itemsPath, type ListView } from './paths'

// The actions of the list of stories. Each covers every item of the story of the number it
// gets, and the database says which items those are. The page binds that number and what the
// list shows (the group, the box for what editors hid, and the search) to the action
// (`submitHide.bind(null, id, view)`), which Next.js keeps encrypted in the form. They are
// input from outside all the same, so each is checked again. A form that sends nothing wrong
// ends on the list as it was, with a notice: it works without JavaScript.

/**
 * Puts every item of a story on the site that the importer judged `doubtful` or `irrelevant`,
 * without a reason. It is on the site within five minutes, unless an editor hid it.
 */
export async function submitApprove(itemId: number, view: ListView) {
  const { userId } = await requireRole(...editorRoles)
  const id = parseItemId(itemId)
  const list = cleanView(view)

  if (id === undefined) {
    redirect(itemsPath(list, { fout: 'weg' }))
  }

  const outcome = await approveStory(getDatabase().db, userId, id)

  redirect(outcome === 'missing' ? itemsPath(list, { fout: 'weg' }) : itemsPath(list, { opgenomen: id }))
}

/**
 * Hides every item of a story with the reason from the form: a choice from the list of
 * reasons, and for "Anders" the text of the editor (see `parseHideReason`). Without a choice,
 * with "Anders" and no text, or with a text that is too long, nothing happens and the list
 * shows the error at the story, with "Anders" still chosen. The story is gone from the site
 * within five minutes (see `src/headlines.ts` and `src/podcasts.ts`).
 */
export async function submitHide(itemId: number, view: ListView, formData: FormData) {
  const { userId } = await requireRole(...editorRoles)
  const id = parseItemId(itemId)
  const list = cleanView(view)

  if (id === undefined) {
    redirect(itemsPath(list, { fout: 'weg' }))
  }

  const choice = formData.get('reden')
  const reason = parseHideReason(choice, formData.get('toelichting'))

  if ('error' in reason) {
    redirect(
      itemsPath(list, {
        bericht: id,
        fout: `reden-${reason.error}`,
        ...(choice === otherReasonKey ? { keuze: otherReasonKey } : {}),
      }),
    )
  }

  const outcome = await hideStory(getDatabase().db, userId, id, reason.reason)

  redirect(outcome === 'missing' ? itemsPath(list, { fout: 'weg' }) : itemsPath(list, { verborgen: id }))
}

/** Shows every hidden item of a story again. */
export async function submitShow(itemId: number, view: ListView) {
  const { userId } = await requireRole(...editorRoles)
  const id = parseItemId(itemId)
  const list = cleanView(view)

  if (id === undefined) {
    redirect(itemsPath(list, { fout: 'weg' }))
  }

  const outcome = await showStory(getDatabase().db, userId, id)

  redirect(outcome === 'missing' ? itemsPath(list, { fout: 'weg' }) : itemsPath(list, { getoond: id }))
}

/** Takes back every approval of a story: its items are what the filter said again. */
export async function submitUnapprove(itemId: number, view: ListView) {
  const { userId } = await requireRole(...editorRoles)
  const id = parseItemId(itemId)
  const list = cleanView(view)

  if (id === undefined) {
    redirect(itemsPath(list, { fout: 'weg' }))
  }

  const outcome = await unapproveStory(getDatabase().db, userId, id)

  redirect(outcome === 'missing' ? itemsPath(list, { fout: 'weg' }) : itemsPath(list, { teruggezet: id }))
}

/**
 * What the list shows, checked again: a group that is none becomes `on-site`, and a page that
 * is no number the first.
 */
function cleanView(view: ListView): ListView {
  const group = view?.group === 'not-on-site' ? 'not-on-site' : 'on-site'

  return {
    editorsOnly: group === 'not-on-site' && view?.editorsOnly === true,
    group,
    page: parsePage(String(view?.page)),
    search: parseSearch(view?.search),
  }
}
