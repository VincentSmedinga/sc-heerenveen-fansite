# De lijst van spelers van sc Heerenveen is een tweede getuige voor namen, geen bron

- **Datum:** 10 november 2026
- **Besluit:** de import leest de pagina "Lijst van spelers van sc Heerenveen (mannen)" van de Nederlandse Wikipedia (`importPlayerList`, #1028) om te melden welke personen niet op de lijst staan en welke titels op de lijst geen persoon van ons zijn, en om een schrijfwijze te toetsen.
  Ze vult geen speler of seizoen en verandert geen naam.
  Eén verzoek met `?action=raw`, via de fetcher met de regels van de andere lezers, hoogstens eens per dag, in de run van de feeds.
  De titels staan in `player_list_titles`; een pagina die niet te lezen is of geen titels heeft, laat ze zoals ze zijn en geeft een regel `Player list: not read, …` in het logboek.
  `playerListReport` vergelijkt ze met `persons.wikipedia_page`, op dezelfde manier als `similarPersons`: een titel die alleen in een teken verschilt, telt als dezelfde persoon en is een schrijfwijze die verschilt.
  De titels van `personsWhoDiffer` en van `personTitleAliases` (de beslissingen van #1027) komen er niet in.
  `pnpm run import:status` toont de aantallen en de eerste titels onder `Player list`, en de pagina Kwaliteit in het beheer toont ze naast de personen die op elkaar lijken.
- **Waarom:** de lijst heeft geen seizoenen (alle spelers van alle tijden), dus ze past niet bij de plaats van een bron in de volgorde van bronnen; ze is wel een tweede bron voor een naam.
  `personTitleAliases` staat daarom, net als `personsWhoDiffer`, in het databasepakket: de pagina Kwaliteit leest hem ook.
- **Alternatieven:** de lijst als bron voor spelers (kan niet zonder seizoenen); de lijst niet lezen (fouten in namen vind je dan alleen met de hand); de lijst bij elke run lezen (een verzoek per run voor een pagina die zelden verandert).
- **Later:** sinds 10 november 2026 (#1052) bewaart de import bij elke titel ook het land van de eerste vlag, en krijgt de persoon van die titel dat land met de bron `list`.
  De lijst maakt nog steeds geen speler en verandert geen naam; zie _Van de lijst van spelers telt de eerste vlag_.
