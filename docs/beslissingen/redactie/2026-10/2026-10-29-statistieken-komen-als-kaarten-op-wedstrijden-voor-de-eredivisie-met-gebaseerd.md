# Statistieken komen als kaarten op Wedstrijden, voor de Eredivisie, met "Gebaseerd op"

- **Datum:** 29 oktober 2026
- **Besluit:** nieuwe statistieken komen als kaart in de zijbalk van `/wedstrijden`.
  Een kaart telt alleen de Eredivisie, tenzij hij over de beker gaat.
  Een kaart blijft zichtbaar bij weinig wedstrijden en zegt waarop hij is gebaseerd.
  Voorspellingen en lijnen voor Europa of degradatie komen er niet in.
- **Waarom:** de pagina heeft al zeven kaarten en de navigatie is voorbereid op een splitsing in subpagina's, dus nu extra kaarten bouwen kost later weinig werk.
  Een regel voor de competitie maakt de cijfers vergelijkbaar, en een schakelaar volgt (#406).
  Vroeg in het seizoen zijn de aantallen klein, maar de zin "Gebaseerd op" zegt dat eerlijk.
  Een voorspelling is een mening, geen feit uit de bron.
- **Gevolg:** de bestaande kaarten Doelpuntenmakers, De nul gehouden en Doelpunten per kwartier tellen de beker nog mee, tot de schakelaar van #406 er is.
  De zin "Gebaseerd op" komt uit één stukje code, `BasedOn` in `MatchViews.tsx`.
- **Alternatieven:** een eigen pagina of tabbladen voor de statistieken (komt met #363).
  De beker meetellen (de bestaande kaarten verschillen al, één regel is duidelijker).
  Een statistiek verbergen tot er genoeg wedstrijden zijn (de pagina is dan lang leeg).
- **Later:** zie _De site heeft vier onderdelen: Nieuws, Wedstrijden, Statistieken en Forum_ (31 oktober 2026): nieuwe statistieken komen als kaart op `/statistieken` en niet op `/wedstrijden`.
  De regels voor de Eredivisie en voor "Gebaseerd op" blijven.
- **Later:** zie _De statistieken tellen standaard alle wedstrijden, met een schakelaar naar alleen de Eredivisie_ (31 oktober 2026): de regel "een kaart telt alleen de Eredivisie, tenzij hij over de beker gaat" is vervallen.
  De kaarten tellen standaard de Eredivisie en de KNVB Beker, en de schakelaar kiest alleen de Eredivisie; drie kaarten blijven de Eredivisie.
  Het gevolg dat de bestaande kaarten de beker meetellen "tot de schakelaar van #406 er is" is daarmee opgelost.
- **Later:** zie _De kaart Gemiddeld resultaat toont de top 10 van clubs met minstens 5 wedstrijden en volgt de schakelaar_ (4 november 2026): die kaart telt in "Gebaseerd op" alleen de wedstrijden van de clubs die meedoen.
- **Later:** zie _De kaart "Hoe vaak welke uitslag" toont de aantallen in de tabelkoppen, de competities in een tabel en de doelpunten in een diagram_ (4 november 2026) in `site/`: die kaart zegt het aantal wedstrijden zonder "Gebaseerd op" en zonder "sinds"; de regel voor de andere kaarten blijft tot #494.
- **Later:** zie _De zin onder een kaart met cijfers zegt alleen waarop de telling rust_ (9 november 2026): de zin heet niet meer "Gebaseerd op …".
  Het voorvoegsel is weg, de vaste plek in de kaart blijft.
- **Later:** zie _De pagina van een club heeft een kaart met doelpuntenmakers, vanaf 5 wedstrijden_ (4 november 2026): de regel "een kaart blijft zichtbaar bij weinig wedstrijden" geldt niet voor die kaart; die is er pas bij minstens 5 wedstrijden tegen de club.
