# Cijfers staat in de balk van Wedstrijden, en Statistieken is geen onderdeel meer

- **Datum:** 6 november 2026
- **Besluit:** de pagina Statistieken heet Cijfers en staat in de balk van Wedstrijden, naast Tegenstanders (#771).
  - **De adressen:** `/cijfers`, `/cijfers/<seizoen>` en `/cijfers/kies`, met dezelfde regels als de oude adressen voor een onbekend seizoen en een onbekende keuze.
    `/statistieken`, `/statistieken/<seizoen>` en `/statistieken/kies` bestaan niet meer, zonder omleiding (zie _Adressen noemen de zaak en niet het menu, en er komen geen omleidingen_).
    `cijfers` staat in `reservedSlugs` en `statistieken` is eruit, omdat het geen pagina meer is.
  - **Het menu:** Nieuws, Wedstrijden, Spelers en Forum.
    Wedstrijden is het huidige onderdeel op `/wedstrijden`, en op `/cijfers` en op `/cijfers/<seizoen>` is het `aria-current="true"` met Cijfers als huidige subpagina in de balk, zoals bij Tegenstanders.
  - **Wat meereist:** de balk houdt de keuze Alle wedstrijden / Eredivisie vast in beide links, en de link naar Cijfers houdt ook het seizoen van de pagina vast, zoals het menu doet voor Wedstrijden en Spelers.
    Van Cijfers naar Spelers en terug reist het seizoen dus mee: Spelers staat in het menu, en terug gaat via Wedstrijden naar de balk.
  - **De naam:** de kop, de titel, de beschrijving, de balk "Op deze pagina:", de README's en de pagina's Over ons en Updates zeggen Cijfers.
    Het label `statistics` op GitHub en de namen van bestanden en functies, zoals `statisticsShortcuts` en `statistics-page.tsx`, blijven zoals ze zijn.
  - **De code:** de mappen `app/statistieken` en `app/@shortcuts/statistieken` verhuisden met `git mv` naar `cijfers`.
    Het slot `@subnav` kreeg een route voor `/cijfers` en `/cijfers/[seizoen]`, en `MatchesBar` krijgt het seizoen van de pagina.
- **Waarom:** de pagina heette al in de beslissing van #768 Cijfers, en een balk met alleen Tegenstanders had ruimte voor de cijfers van het seizoen.
  Wie wedstrijden zoekt, vindt de cijfers eronder, en het menu blijft op vier onderdelen.
- **Alternatieven:** Cijfers als eigen onderdeel van het menu (vijf onderdelen).
  Omleidingen met 308 van de oude adressen (nu niet nodig).
- **Later:** vult _Het hoofdmenu heeft vier onderdelen: Nieuws, Wedstrijden, Spelers en Forum_ aan: de cijfers van het seizoen staan onder Wedstrijden.
  Alle beslissingen hierboven die de pagina Statistieken noemen, bedoelen sinds #771 Cijfers.
- **Later:** zie _Cijfers is twee pagina's, onder Wedstrijden en onder Spelers_ (14 november 2026): de adressen zijn nu `/wedstrijden/cijfers`, `/wedstrijden/cijfers/<seizoen>` en `/wedstrijden/cijfers/kies`; `/cijfers` geeft "niet gevonden".
- **Later:** zie _Cijfers is zes themapagina's in de balk van Wedstrijden_ (#1812): de pagina Cijfers van de wedstrijden bestaat niet meer.
  De balk van Wedstrijden heeft nu een link per themapagina, naast Tegenstanders en Zoeken.
