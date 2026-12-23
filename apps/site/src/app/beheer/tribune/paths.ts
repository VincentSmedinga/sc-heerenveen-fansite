import type { StoryView } from '#src/beheer/fan-stories'

/** The screen of the stories of fans in the admin. */
export const tribunePath = '/beheer/tribune'

/** What the screen says after a decision, by the value of `?melding=`. */
export const decisionNotices = {
  afgewezen: 'Afgewezen. Het verhaal komt niet op de site.',
  gehaald: 'Van de site gehaald. Het staat er binnen vijf minuten niet meer.',
  goedgekeurd: 'Goedgekeurd. Staat binnen vijf minuten op de site.',
  'goedgekeurd-zonder-pagina':
    'Goedgekeurd. Deze speler heeft geen pagina op de site, dus het verhaal is niet te zien.',
  weg: 'Dit verhaal is al beoordeeld of er niet meer.',
} as const

export type DecisionNotice = keyof typeof decisionNotices

export const changedNotice = 'Deze tekst is gewijzigd terwijl je keek. Lees de tekst opnieuw.'

/**
 * The address of a view. `melding` and `gewijzigd` say what the last decision led to, for the
 * story of the number.
 */
export function tribuneViewPath(
  view: StoryView,
  extra: { gewijzigd?: number; melding?: DecisionNotice; verhaal?: number } = {},
) {
  const parameters = new URLSearchParams(view === 'wachtend' ? {} : { toon: view })

  for (const [name, value] of Object.entries(extra)) {
    parameters.set(name, String(value))
  }

  const query = parameters.toString()

  return query === '' ? tribunePath : `${tribunePath}?${query}`
}
