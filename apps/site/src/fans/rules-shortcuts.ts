/**
 * The links in the bar "Op deze pagina" of the page with the rules: one to the card of each
 * game, one to the card Van de tribune and one to the card Account, in the order of the cards.
 * The ids are those of the headings in app/fans/spelregels/RulesCards.tsx (a test checks it).
 */
export const rulesShortcuts = [
  { href: '#prognose', label: 'Prognose' },
  { href: '#uitblinker', label: 'Uitblinker' },
  { href: '#fjouwer', label: 'Fjouwer' },
  { href: '#tribune', label: 'Van de tribune' },
  { href: '#account', label: 'Account' },
] as const
