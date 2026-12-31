// One spelling for a person the old editors typed in more than one way. The names of the
// opponents are free text in the line-ups and the events, so `Dirk Kuijt` and `Dirk Kuyt` would
// be two players. The owner decided the first spellings below; the others are the spelling of
// the article on nl.wikipedia (en.wikipedia where nl has none), for a typo or a spelling of the
// same person; a few (`Bob Penders`, `Martin van Duren`, `Tom van Mol`) sit in a group with
// another person and only turn the misspelling into its own person. `Erwin Koen` is not one of
// them: he and Erwin Koeman are both in the line-up of the same match. Any other near-duplicate
// stays as it is and is listed by the check report (`old-site-name-clusters.ts`) for the owner
// to decide.
// The owner decided four more on 10 November 2026 (issue 1027): Jan Harm Schippers, Radoslav
// Samardžić, Robert van den Berg and Uğur Yıldırım. The same four are in `personTitleAliases`.
// The same day (issue 1045) he chose Igor Korneev, Radu Gușatu, Arek Radomski and Hjalte Bo
// Nørregaard. On 31 December 2026 (issue 3008) he chose Leeroy Echteld and Ali Elkhattabi:
// those two are in `renamedPlayers`.
// A name of a player of ours comes from the old table `speler` or from a code, and goes through
// the same corrections (`resolveOldSiteCode`), so the step `spelers` finds a player who is in
// `players` already from another source, such as the squad of Wikipedia, and adds no other.

/**
 * The players whose name the database had before the owner chose another spelling, with the
 * title of their article, which stays. The importer turns the old spelling into the new one
 * wherever it reads a name: in the files of the old fansite (`oldSiteNameCorrections`), in the
 * files of the centenary book and in the matches the book keeps to put back. The step
 * `schrijfwijzen` renames what the database has already (`renamed-players.ts`).
 */
export const renamedPlayers: readonly {
  from: string
  /** The old surname, when a goal that names only that must still find him. */
  surname?: string
  title: string
  to: string
}[] = [
  { from: 'Ali El Khattabi', surname: 'El Khattabi', title: 'Ali El Khattabi', to: 'Ali Elkhattabi' },
  { from: 'Lee-Roy Echteld', title: 'Lee-Roy Echteld', to: 'Leeroy Echteld' },
]

const newNames: ReadonlyMap<string, string> = new Map(renamedPlayers.map(({ from, to }) => [from, to]))

/** The name of a renamed player in his new spelling, and any other name as it is. */
export const chosenName = (name: string): string => newNames.get(name) ?? name

/** The spelling the editors typed, and the one spelling it becomes. */
export const oldSiteNameCorrections: ReadonlyMap<string, string> = new Map([
  ...newNames,
  ['Abdelkrim el Hadrioui', 'Abdelkrim El Hadrioui'],
  ['Aleksandar Ilic', 'Aleksandar Ilić'],
  ['Aleksander Ilic', 'Aleksandar Ilić'],
  ['Ali Bouassaboun', 'Ali Boussaboun'],
  ['Andre Bergdølmo', 'André Bergdølmo'],
  ['Andwelé Slory', 'Andwélé Slory'],
  ['Arkadiusz Radomski', 'Arek Radomski'],
  ['Arno Slot', 'Arne Slot'],
  ['Bart van den Eede', 'Bart Van Den Eede'],
  ['Bernhard Schuiteman', 'Bernard Schuiteman'],
  ['Bjorn Daelemans', 'Björn Daelemans'],
  ['Bob Penders', 'Rob Penders'],
  ['Boldizsár Bödör', 'Boldizsár Bodor'],
  ['Charly van den Ouweland', 'Charlie van den Ouweland'],
  ['Czaba Fehér', 'Csaba Fehér'],
  ['DaMarcus Beasly', 'DaMarcus Beasley'],
  ['Damiën Hertog', 'Damien Hertog'],
  ['Danny Guyt', 'Danny Guijt'],
  ['David Bystron', 'David Bystroň'],
  ['David Bystroò', 'David Bystroň'],
  ['Dirk-Jan Derksen', 'Dirk Jan Derksen'],
  ['Dirk Kuyt', 'Dirk Kuijt'],
  ['Edward Linksens', 'Edward Linskens'],
  ['Edwin van de Looi', 'Erwin van de Looi'],
  ['Eric Kortchaguine', 'Erik Kortsjagin'],
  ['Erik Kortchaguine', 'Erik Kortsjagin'],
  ['Ervin Lee', 'Urvin Lee'],
  ['Étienne Shew-Atjon', 'Etienne Shew-Atjon'],
  ['Evgenyi Levchenko', 'Evgeniy Levchenko'],
  ['Fernando Picun', 'Fernando Picún'],
  ['Frantisek Metelka', 'František Metelka'],
  ['Frantisek Rajtoral', 'František Rajtoral'],
  ['Gábor Bábos', 'Gábor Babos'],
  ['Georgi Gakhokidze', 'Giorgi Gakhokidze'],
  ['Gerry Senden', 'Ger Senden'],
  ['Ger Schaap', 'Gerrie Schaap'],
  ['Gorgi Gakhokidze', 'Giorgi Gakhokidze'],
  ['Guilliano Grot', 'Guillano Grot'],
  ['Hazem Eman', 'Hazem Emam'],
  ['Hennie Meijer', 'Henny Meijer'],
  ['Henri van der Vegt', 'Henry van der Vegt'],
  ['Heurelho da Silva Gomes', 'Heurelho Gomes'],
  ['Hjalte Bonorregaard', 'Hjalte Bo Nørregaard'],
  ['Hjalte Norregaard', 'Hjalte Bo Nørregaard'],
  ['Hjalte Nørregaard', 'Hjalte Bo Nørregaard'],
  ['Hossam Ghali', 'Hossam Ghaly'],
  ['Houssine Bezzai', 'Houssin Bezzai'],
  ['Humphery Rudge', 'Humphrey Rudge'],
  ['Humprey Rudge', 'Humphrey Rudge'],
  ['Igor Kornejev', 'Igor Korneev'],
  ['Igor Korneyev', 'Igor Korneev'],
  ['Istvan Széker', 'István Szekér'],
  ['Ivan Tzvekov', 'Ivan Tsvetkov'],
  ['Ivan Tzvetkov', 'Ivan Tsvetkov'],
  ['Jan-Harm Schippers', 'Jan Harm Schippers'],
  ['Jan-Willem van Ede', 'Jan Willem van Ede'],
  ['Jan Martens', 'Jan-Pieter Martens'],
  ['Jan Paul Saeijs', 'Jan-Paul Saeijs'],
  ['Jattoo Ceesay', 'Jatto Ceesay'],
  ['Jean Paul de Jong', 'Jean-Paul de Jong'],
  ['Jeffery de Visscher', 'Jeffrey de Visscher'],
  ['Jimmy van Fessem', 'Jim van Fessem'],
  ['Johnny Heitinga', 'John Heitinga'],
  ['John van de Brom', 'John van den Brom'],
  ['John Veltman', 'John Veldman'],
  ['Joris Matthijsen', 'Joris Mathijsen'],
  ['José Fortes Rodriquez', 'José Fortes Rodriguez'],
  ['Jurgen Colin', 'Jürgen Colin'],
  ['Jurgen Dirckx', 'Jürgen Dirkx'],
  ['Jürgen Dirckx', 'Jürgen Dirkx'],
  ['Jürgen Streppel', 'Jurgen Streppel'],
  ['Kemy Augustien', 'Kemy Agustien'],
  ['Kenan Durmusoglo', 'Kenan Durmuşoğlu'],
  ['Kenan Durmusoglu', 'Kenan Durmuşoğlu'],
  ['Kennedy Bakircioglu', 'Kennedy Bakırcıoğlu'],
  ['Kennedy Bakircioglü', 'Kennedy Bakırcıoğlu'],
  ['Kew Jalilens', 'Kew Jaliens'],
  ['Klaas Jan Huntelaar', 'Klaas-Jan Huntelaar'],
  ['Krzystof Bociek', 'Krzysztof Bociek'],
  ['Kurt van der Paar', 'Kurt van de Paar'],
  ['László Bodnar', 'László Bodnár'],
  ['Leonardo Dos Santos', 'Leonardo dos Santos Silva'],
  ['Leonardo dos Santos', 'Leonardo dos Santos Silva'],
  ['Leonhard van Utrecht', 'Leonard van Utrecht'],
  ['Léon Hutten', 'Leon Hutten'],
  ['Lody Rumbiak', 'Lody Roembiak'],
  ['Luc Maes', 'Luuk Maes'],
  ['Lukas Magera', 'Lukáš Magera'],
  ['Magno Mocelín', 'Magno Mocelin'],
  ['Marc Luijpers', 'Mark Luijpers'],
  ['Mark Jan Fledderus', 'Mark-Jan Fledderus'],
  ['Mark Latupeirissa', 'Marc Latupeirissa'],
  ['Mark Luypers', 'Mark Luijpers'],
  ['Mark Nygaard', 'Marc Nygaard'],
  ['Mark Verkuyl', 'Mark Verkuijl'],
  ['Maros Klimpl', 'Maroš Klimpl'],
  ['Martin Cizek', 'Martin Čížek'],
  ['Martin Èížek', 'Martin Čížek'],
  ['Martin Raska', 'Martin Raška'],
  ['Martin Reynders', 'Martin Reijnders'],
  ['Martin van Duren', 'Mart van Duren'],
  ['Matthieu Assou-Ekotto', 'Mathieu Assou-Ekotto'],
  ['Milan Berck-Beelenkamp', 'Milan Berck Beelenkamp'],
  ['Mourad Mgizhrat', 'Mourad Mghizrat'],
  ['Mugur Radu Gușatu', 'Radu Gușatu'],
  ['Muslui Nalbantoglu', 'Muslu Nalbantoğlu'],
  ['Muslu Nalbantoglu', 'Muslu Nalbantoğlu'],
  ['Nebojsa Gudelj', 'Nebojša Gudelj'],
  ['Nebosja Gudelj', 'Nebojša Gudelj'],
  ['Nordin Boukhari', 'Nourdin Boukhari'],
  ['Ode Thomson', 'Ode Thompson'],
  ['Osmane Sanou', 'Ousmane Sanou'],
  ['Pacal Heije', 'Pascal Heije'],
  ['Paul Matthijsen', 'Paul Matthijs'],
  ['Paulo Roberto Rink', 'Paulo Rink'],
  ['Pavel Mikalevitch', 'Pavel Mikhalevich'],
  ['Pavel Mikhalevitch', 'Pavel Mikhalevich'],
  ['Pedrag Djordjevic', 'Predrag Djordjevic'],
  ['Peter Zois', 'Peter Zoïs'],
  ['Radoslav Samardzic', 'Radoslav Samardžić'],
  ['Radoslav Samarzic', 'Radoslav Samardžić'],
  ['Radu Gusatu', 'Radu Gușatu'],
  ['Rafael Piresvieira', 'Rafael Pires Vieira'],
  ['Rahim Ouedraego', 'Rahim Ouédraogo'],
  ['Rahim Ouedraegou', 'Rahim Ouédraogo'],
  ['Rahim Ouedraogo', 'Rahim Ouédraogo'],
  ['Raymond Attevelt', 'Raymond Atteveld'],
  ['Regilio Simons', 'Regillio Simons'],
  ['Rene Bot', 'René Bot'],
  ['René van de Brink', 'René van den Brink'],
  ['Robbie Alflen', 'Rob Alflen'],
  ['Robert McKinnon', 'Rob McKinnon'],
  ['Roberto Lankohr', 'Roberto Lanckohr'],
  ['Robert van der Berg', 'Robert van den Berg'],
  ['Ronald Jansen', 'Roland Jansen'],
  ['Ronnie Venema', 'Ronny Venema'],
  ['Rui Montero', 'Rui Monteiro'],
  ['Ruud Bond', 'Ruud Brood'],
  ['Said Boutahar', 'Saïd Boutahar'],
  ['Sjinji Ono', 'Shinji Ono'],
  ['Stefan Petterson', 'Stefan Pettersson'],
  ['Sylvan Inia', 'Silvan Inia'],
  ['Tarek Sektioui', 'Tarik Sektioui'],
  ['Thomás Galásek', 'Tomáš Galásek'],
  ['Tijjani Babangida', 'Tijani Babangida'],
  ['Tomás Galásek', 'Tomáš Galásek'],
  ['Tomeck Iwan', 'Tomasz Iwan'],
  ['Tomek Iwan', 'Tomasz Iwan'],
  ['Tommy Simons', 'Timmy Simons'],
  ['Tom van der Leegte', 'Tommie van der Leegte'],
  ['Tom van Mol', 'Tom Van Mol'],
  ['Ugur Yildirim', 'Uğur Yıldırım'],
  ['Ullrich van Gobbel', 'Ulrich van Gobbel'],
  ['Ulrich Crüden', 'Ulrich Cruden'],
  ['Virgil Breetvelt', 'Virgil Breetveld'],
  ['Virgillio Teixeira', 'Virgilio Teixeira'],
  ['Wasio Taiwo', 'Wasiu Taiwo'],
  ['Wilfried Bouma', 'Wilfred Bouma'],
  ['Yevgeni Levchenko', 'Evgeniy Levchenko'],
  ['Youessef Mariana', 'Youssef Mariana'],
  ['Youssef El-Akchaoui', 'Youssef El Akchaoui'],
  ['Youssouf Fertout', 'Youssef Fertout'],
  ['Youssouf Mariana', 'Youssef Mariana'],
  ['Zeljko Kalac', 'Željko Kalac'],
  ['Zeljko Petrovic', 'Željko Petrović'],
  ['Zjelko Kalac', 'Željko Kalac'],
  ['Zjelko Petrovic', 'Željko Petrović'],
])

/** The name in a field of the file with single spaces and the owner's correction, or empty. */
export function cleanOldSiteName(name: null | string): string {
  const clean = (name ?? '').replace(/\s+/gu, ' ').trim()

  return oldSiteNameCorrections.get(clean) ?? clean
}
