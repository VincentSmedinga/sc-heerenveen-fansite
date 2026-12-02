/**
 * The links in the bar under the header of /spelers/cijfers: the cards in the order of the
 * page, the main column first, which is the order on a narrow screen: the card Doelpuntenmakers
 * and the card with the goals that stand out. The credit is not a card to jump to. They are the
 * same cards for a season that is over, so the bar is too. The ids are those of their headings.
 */
export const playerFiguresShortcuts = [
  { href: '#doelpuntenmakers', label: 'Doelpuntenmakers' },
  { href: '#doelpunten-per-linie', label: 'Linies' },
  { href: '#bijzondere-doelpunten', label: 'Bijzondere doelpunten' },
] as const

/**
 * The bar of /spelers/cijfers for a season: the links above, and when the season has match
 * reports the cards from them (#832) in the order of the page: the table Alle spelers after
 * Doelpuntenmakers in the main column, and the lists Assists, Minuten, Invallers die scoorden,
 * Volle wedstrijden, Vaakst gewisseld and Vaakst ingevallen at the start of the sidebar. A
 * season without reports has none of these cards, so the bar has no links to them.
 */
export function playerFiguresShortcutsFor(hasReports: boolean) {
  if (!hasReports) {
    return playerFiguresShortcuts
  }

  const [scorers, lines, special] = playerFiguresShortcuts

  return [
    scorers,
    { href: '#alle-spelers', label: 'Alle spelers' },
    lines,
    { href: '#assists', label: 'Assists' },
    { href: '#minuten', label: 'Minuten' },
    { href: '#invallers-die-scoorden', label: 'Invallers' },
    { href: '#volle-wedstrijden', label: 'Volle wedstrijden' },
    { href: '#vaakst-gewisseld', label: 'Gewisseld' },
    { href: '#vaakst-ingevallen', label: 'Ingevallen' },
    special,
  ] as const
}

/**
 * The bar of /spelers/cijfers/alle: the eight cards in the order of the page, the main column
 * first. A card that has nothing to say is not on the page, and the bar leaves it out too (see
 * `allSeasonsShortcutsFor`). The ids are those of their headings.
 */
export const allSeasonsShortcuts = [
  { href: '#topscorers-sinds-1990-91', label: 'Topscorers' },
  { href: '#clubtopscorer-per-seizoen', label: 'Clubtopscorer' },
  { href: '#records', label: 'Records' },
  { href: '#hattricks', label: 'Hattricks' },
  { href: '#strafschoppen', label: 'Strafschoppen' },
  { href: '#meeste-seizoenen-in-de-selectie', label: 'Selectie' },
  { href: '#doelpunten-per-linie', label: 'Linies' },
  { href: '#doelpunten-per-land', label: 'Landen' },
] as const

/** The bar of /spelers/cijfers/alle for the cards that are on the page. */
export const allSeasonsShortcutsFor = ({
  clubTopScorers,
  goalsPerCountry,
  goalsPerLine,
  hattricks,
  penalties,
  records,
  scorers,
  squadSeasons,
}: {
  clubTopScorers: boolean
  goalsPerCountry: boolean
  goalsPerLine: boolean
  hattricks: boolean
  penalties: boolean
  records: boolean
  scorers: boolean
  squadSeasons: boolean
}) =>
  allSeasonsShortcuts.filter(({ href }) =>
    href === '#topscorers-sinds-1990-91'
      ? scorers
      : href === '#clubtopscorer-per-seizoen'
        ? clubTopScorers
        : href === '#records'
          ? records
          : href === '#hattricks'
            ? hattricks
            : href === '#strafschoppen'
              ? penalties
              : href === '#meeste-seizoenen-in-de-selectie'
                ? squadSeasons
                : href === '#doelpunten-per-linie'
                  ? goalsPerLine
                  : goalsPerCountry,
  )
