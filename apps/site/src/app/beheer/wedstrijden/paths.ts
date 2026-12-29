import { seasonSlug } from '#src/seasons'

export const matchesPath = '/beheer/wedstrijden'

/** The address of the form that adds a match no import reads. */
export const addPath = `${matchesPath}/nieuw`

/**
 * Where "Annuleren" goes back to: the address in `terug` when it is a page of the admin, and
 * otherwise the list of the matches. Anything else, such as another site, is ignored.
 */
export function backPathOf(back: unknown): string | undefined {
  return typeof back === 'string' && /^\/beheer(?:[/?#]|$)/u.test(back) && !back.includes('\\') ? back : undefined
}

/** The address of the screen that ends a match that is still being played. */
export function finishPath(id: number) {
  return `${matchesPath}/${id}/gegevens/afgelopen`
}

/** The anchor of the group Te doen in the list of the matches. */
export const todoAnchor = 'te-doen'

/**
 * The address of the list of the matches of a season (none is the current one), at its group
 * Te doen when `todo` is set.
 */
export function listPath(season?: string, { todo = false }: { todo?: boolean } = {}) {
  const path = season === undefined ? matchesPath : `${matchesPath}?seizoen=${seasonSlug(season)}`

  return todo ? `${path}#${todoAnchor}` : path
}

/** The address of the quick screen that keeps a record up to date during the match. */
export function livePath(id: number) {
  return `${matchesPath}/${id}/gegevens/live`
}

/**
 * The address of a part of the form of a match (issue 1162), with what the last action left to
 * say, where the editor came from (`terug`), and the column of the table of Kwaliteit that the
 * editor works through (`kolom`, issue 1163): `/beheer/wedstrijden/412/doelpunten`. The column
 * of the kick-off goes to its card in the part `uitslag`.
 */
export function matchPartPath(
  id: number,
  part: string,
  query: { back?: string | undefined; column?: string | undefined; done?: string | undefined } = {},
) {
  const search = new URLSearchParams()

  if (query.done !== undefined) {
    search.set('gedaan', query.done)
  }
  if (query.back !== undefined) {
    search.set('terug', query.back)
  }
  if (query.column !== undefined) {
    search.set('kolom', query.column)
  }

  const path = search.size === 0 ? `${matchesPath}/${id}/${part}` : `${matchesPath}/${id}/${part}?${search}`

  return query.column === 'aftrap' ? `${path}#aftrap-kop` : path
}

/** The address of the form of a match, with what the last action left to say (`gedaan`). */
export function matchPath(id: number, done?: string) {
  return done === undefined ? `${matchesPath}/${id}` : `${matchesPath}/${id}?gedaan=${done}`
}

/**
 * The address of the screen with the opponent's players of a match (#2356, #2392): with `row`
 * the chooser for that row of the line-up, with `goal` the one for the scorer of that goal,
 * with `search` the persons of a search. `done` is what the last action left to say. The
 * fragment puts the focus on the result.
 */
export function opponentsPath(
  id: number,
  {
    done,
    goal,
    row,
    search,
  }: {
    done?: string | undefined
    goal?: number | undefined
    row?: number | undefined
    search?: string | undefined
  } = {},
) {
  const query = new URLSearchParams()

  if (row !== undefined) {
    query.set('rij', String(row))
  }
  if (goal !== undefined) {
    query.set('doelpunt', String(goal))
  }
  if (search !== undefined) {
    query.set('zoek', search)
  }
  if (done !== undefined) {
    query.set('gedaan', done)
  }

  const path = `${matchesPath}/${id}/tegenstander`

  return query.size === 0 ? path : `${path}?${query}${done === undefined ? '' : '#resultaat'}`
}

/** The address of the screen that reads a pasted text into the record of a match. */
export function pastePath(id: number) {
  return `${matchesPath}/${id}/gegevens/plakken`
}

/**
 * The address of the screen with the quotes of forum members at a match, with what the last
 * action left to say.
 */
export function quotesPath(id: number, done?: string) {
  return done === undefined ? `${matchesPath}/${id}/citaten` : `${matchesPath}/${id}/citaten?gedaan=${done}`
}

/** The anchor of the notice of the card of the written report. */
export const reportNoticeAnchor = 'geschreven-verslag-melding'

/** The address of the record screen of a match, with what the last action left to say. */
export function recordPath(id: number, done?: string) {
  return done === undefined ? `${matchesPath}/${id}/gegevens` : `${matchesPath}/${id}/gegevens?gedaan=${done}`
}

/** The address of the preview of the record of a match in a window of its own. */
export function recordPreviewPath(id: number) {
  return `${matchesPath}/${id}/gegevens/voorbeeld`
}

/**
 * The address of the page of a match after its written report was hidden or shown (issue
 * 2873): the fragment scrolls to the notice in the card, which takes the focus itself
 * (`FocusOnLoad`).
 */
export function reportPath(id: number, done: string) {
  return `${matchPath(id, done)}#${reportNoticeAnchor}`
}
