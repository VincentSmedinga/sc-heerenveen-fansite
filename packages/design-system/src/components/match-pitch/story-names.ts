/**
 * Made-up surnames as long as the longest of the players of the club: of 15, 14, 13 and 10
 * letters, and one with a prefix. Together with a few short ones, for the stories of a pitch.
 */
export const storySurnames = [
  'Voorbeeldhoeven',
  'Proefstraveldt',
  'Dummywoudstra',
  'Sjabloonma',
  'Van der Demo',
  'Testdorpsma',
  'Modelhuizen',
  'Kopie',
  'Maquette',
  'Nepper',
  'Schets',
] as const

/** The elements of a pitch whose words stay whole. */
export const wholeWordParts =
  '.hf-pitch-player-surname, .hf-match-pitch-team-club, .hf-season-pitch-legend li > span:last-child'
