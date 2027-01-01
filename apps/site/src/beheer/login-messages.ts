// What a request for a login link that goes back to the form says, on the login page of the
// admin and on the page of the gate of acceptance (#302).

export const loginMessages = {
  link: 'Die link werkt niet meer. Vraag hieronder een nieuwe aan.',
  ongeldig: 'Vul een e-mailadres in, zoals naam@voorbeeld.nl.',
  'te-veel': 'Er zijn te veel links gevraagd. Probeer het over een kwartier opnieuw.',
} as const

export const isLoginMessage = (value: string | string[] | undefined): value is keyof typeof loginMessages =>
  typeof value === 'string' && Object.hasOwn(loginMessages, value)
