# De selectie heeft een eigen gezondheidsrij, en een bekende speler houdt zijn zoekterm

- **Datum:** 26 oktober 2026
- **Besluit:** de import van de selectie heeft een eigen tabel voor de gezondheid, `squad_imports`, met dezelfde velden als `match_imports`, en een eigen uur: hij loopt in dezelfde run als de wedstrijden, na de wedstrijden, en een fout in de ene stopt de andere niet.
  De pagina van de selectie staat in `wikipedia_pages` met `kind` `squad`, voor de bronvermelding op de zoekpagina (#107).
  `listWikipediaPages` geeft alleen de pagina's van de wedstrijden, dus de selectie staat niet in de bronvermelding van `/wedstrijden`.
  Een goede lezing vervangt de selectie van het lopende seizoen, maar zet de zoekterm alleen bij een nieuwe speler: een speler die er al is, houdt de zoekterm die hij heeft.
  De naam geldt als dezelfde speler zoals de database namen vergelijkt, zonder accenten en hoofdletters.
  Een naam die met een voorvoegsel begint, zoals "Van Bergen", heeft geen voornaam en blijft heel.
  De seed zet een verzonnen selectie, maar alleen in een lopend seizoen zonder spelers, zoals bij de verzonnen wedstrijden (zie _De verzonnen wedstrijden komen alleen in een leeg seizoen_).
- **Waarom:** een eigen rij houdt een mislukte selectie en een mislukte wedstrijdlezing uit elkaar, en de wedstrijden en de feeds gaan door als de tabel van de selectie verandert.
  Een zoekterm die de import elk uur terugzet, maakt de eigen kolom zinloos: een verbetering voor één speler, zoals "Jan Paul van Hecke", blijft zo staan tot hij vertrekt.
- **Alternatieven:** de gezondheid van de selectie in `match_imports` zetten (een kolom of rij erbij voor iets wat een eigen uur en een eigen uitkomst heeft).
  De zoekterm bij elke lezing opnieuw afleiden (de eigen kolom heeft dan geen nut).
- **Later:** een goede lezing vervangt de selectie sinds 26 oktober 2026 niet meer: een speler die niet meer in de tabel staat, verdwijnt niet maar blijft staan als "niet meer in de selectie", met zijn `id` en zijn doelpunten; zie _Spelers hebben een vaste `id`, en doelpunten verwijzen ernaar_.
- **Later:** de naam van een persoon komt sinds #715 uit de sorteersleutel van zijn artikel; de zoekterm van een speler (`players.search_term`) blijft voor de zoekpagina. Zie _De import leest de naam van een persoon uit de sorteersleutel van zijn artikel_ hieronder.
