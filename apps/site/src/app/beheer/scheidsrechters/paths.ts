export const refereesPath = '/beheer/scheidsrechters'

/** The address of the list with a filter (`tonen`, none is all) and a search (`q`). */
export function refereeListPath(show?: string, search?: string) {
  const query = new URLSearchParams()

  if (show !== undefined) {
    query.set('tonen', show)
  }
  if (search !== undefined && search !== '') {
    query.set('q', search)
  }

  return query.size === 0 ? refereesPath : `${refereesPath}?${query}`
}

/** The address of the form of a referee, with what the last action left to say (`gedaan`). */
export function refereePath(id: number, done?: string) {
  return done === undefined ? `${refereesPath}/${id}` : `${refereesPath}/${id}?gedaan=${done}`
}

/** The address of the page that merges two referees. */
export const refereeMergePagePath = `${refereesPath}/samenvoegen`

/**
 * The page that merges two referees: the referee the editor came from (`scheidsrechter`), the
 * other (`met`) and which of the two stays (`blijft`, none for the first).
 */
export function refereeMergePath({ id, keptId, withId }: { id: number; keptId?: number; withId: number }) {
  const query = new URLSearchParams({ met: String(withId), scheidsrechter: String(id) })

  if (keptId !== undefined) {
    query.set('blijft', String(keptId))
  }

  return `${refereeMergePagePath}?${query}`
}
