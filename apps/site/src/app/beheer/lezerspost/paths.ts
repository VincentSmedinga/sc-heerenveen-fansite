/** The screen of the messages of visitors. */
export const readerMessagesPath = '/beheer/lezerspost'

/** What the screen says after a button, by the value of `?melding=`, for message `id`. */
export const notices = {
  afgehandeld: (id: number) => `Bericht ${id} is afgehandeld.`,
  opgeslagen: (id: number) => `De notitie bij bericht ${id} is opgeslagen.`,
  'te-lang': (id: number) =>
    `De notitie bij bericht ${id} is te lang en niet opgeslagen. Gebruik hoogstens 500 tekens.`,
  verwijderd: (id: number) => `Bericht ${id} is verwijderd.`,
  weg: (id: number) => `Bericht ${id} is er niet meer of was al afgehandeld.`,
} as const

export type Notice = keyof typeof notices

/**
 * The screen after "Annuleren": the list again, at message `id`, which gets the focus. The
 * part after `#` does that without JavaScript too.
 */
export function cancelPath(id: number) {
  return `${readerMessagesPath}?${new URLSearchParams({ terug: String(id) })}#bericht-${id}`
}

/** The screen that asks to confirm that message `id` is deleted. */
export function confirmPath(id: number) {
  return `${readerMessagesPath}?${new URLSearchParams({ verwijder: String(id) })}`
}

/**
 * The screen after a button. `keer` differs each time, so the notice gets the focus again
 * after the same button.
 */
export function noticePath(melding: Notice, id: number, keer = Date.now()) {
  return `${readerMessagesPath}?${new URLSearchParams({ bericht: String(id), keer: String(keer), melding })}`
}
