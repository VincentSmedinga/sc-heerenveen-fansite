import { renderToString } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type { PersonValues } from '#src/beheer/person-fields'

import { PersonForm } from './PersonForm'

// Every field empty: the form as it opens for a person of whom nothing is known.
const initial = new Proxy({} as PersonValues, { get: (_, name) => (name === 'rugnummers' ? {} : '') })

afterEach(() => {
  vi.restoreAllMocks()
})

describe('the form of a person', () => {
  it('renders without a warning of React about a key (issue 2667)', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    renderToString(
      <PersonForm
        action={async (state) => state}
        cancelHref="/beheer/spelers"
        countries={[{ code: 'NL', label: 'Nederland' }]}
        initial={initial}
        shirtSeasons={[{ doubles: [], id: 1, inSquad: true, locked: null, number: null, season: '2000/01' }]}
      />,
    )

    expect(error).not.toHaveBeenCalled()
  })
})
