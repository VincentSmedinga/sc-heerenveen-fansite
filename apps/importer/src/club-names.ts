import type { ClubFullName } from '@fansite/db/clubs'

/**
 * The clubs that Wikipedia writes under more than one name, each with its full name and its
 * other spellings. The importer looks a name up here first: `Excelsior` is the club `Excelsior
 * Rotterdam`, with or without an article, and the club has one name and one address on the
 * site. A name that is not here works as it does for every club, so `Excelsior Maassluis`, an
 * amateur club in the cup, stays another club.
 *
 * The full name is what the site shows and where the slug comes from. A spelling is only a
 * spelling when it is the same club: add a club only after you checked that it is one (a
 * different article on Wikipedia is a different club).
 *
 * `relevance-terms.ts` has its own list of club names for the filter of the headlines. It has
 * another purpose and stays as it is.
 */
export const clubFullNames: readonly ClubFullName[] = [
  { aliases: ['Excelsior', 'SBV Excelsior'], name: 'Excelsior Rotterdam' },
  { aliases: ['Roda JC'], name: 'Roda JC Kerkrade' },
  // The old fansite calls the club of 2006/07 `Vitória Setúbal FC`; Wikipedia has the matches
  // of 2008/09 against the same club.
  { aliases: ['Vitória Setúbal FC'], name: 'Vitória Setúbal' },
  // The final rankings of 1990/91 to 2002/03 write these clubs otherwise than the pages of our
  // matches against them (#1964). The full name is the name the club has on the site now, so
  // no club changes its name or address: the run only adds the spellings to `club_names`.
  { aliases: ['NAC'], name: 'NAC Breda' },
  { aliases: ['RKC'], name: 'RKC Waalwijk' },
  { aliases: ['Cambuur Leeuwarden'], name: 'SC Cambuur' },
  { aliases: ['FC Den Haag'], name: 'ADO Den Haag' },
  { aliases: ["Heracles '74", "SC Heracles '74"], name: 'Heracles Almelo' },
  { aliases: ['RBC'], name: 'RBC Roosendaal' },
  { aliases: ['TOP'], name: 'TOP Oss' },
  { aliases: ['BVV Den Bosch'], name: 'FC Den Bosch' },
  { aliases: ['FC Haarlem'], name: 'Haarlem' },
  // The club was called Dordrecht '90 in 1994/95; the old fansite made it a club of its own.
  // The site adds up the standings with the same pair before the run merges them (#2044).
  { aliases: ["Dordrecht '90"], name: 'FC Dordrecht' },
  // Clubs without other spellings, listed so the run gives them the address of their name:
  // their slug was made when `clubSlug` lost the ø and the æ (#1121), and a club keeps its slug
  // otherwise. Only the repair at the start of a run reads these two lines; the lookup is the
  // same as for any club.
  { aliases: [], name: 'Lillestrøm SK' },
  { aliases: [], name: 'Næstved IF' },
  // The old fansite wrote the a with a tilde in place of a macron. A spelling without the mark
  // is the same to the lookup, so this line only makes the repair give the club its name.
  { aliases: [], name: 'FK Metalurgs Liepāja' },
]
