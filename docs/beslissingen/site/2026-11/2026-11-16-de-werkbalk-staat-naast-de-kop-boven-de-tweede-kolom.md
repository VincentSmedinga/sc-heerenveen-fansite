# De werkbalk staat naast de kop, boven de tweede kolom

- **Datum:** 16 november 2026
- **Besluit:** vanaf 52 rem staat de werkbalk van elke openbare pagina in de tweede kolom, in de rij van het kopblok, met zijn bovenkant op de hoogte van de bovenkant van de paginanaam (#1324).
  Het kopblok is de paginanaam met de meta eronder, in de eerste kolom.
  Dat geldt voor elke pagina met een werkbalk, ook als de inhoud eronder over beide kolommen loopt, zoals Cijfers van wedstrijden en een club in Tegenstanders zonder zijkaart.
  Onder 52 rem verandert niets: kop, werkbalk en inhoud staan elk op een eigen rij, in die volgorde.
  `pageAreas` zet de rij `head toolbar` in plaats van twee rijen, en de pagina's met eigen rijen (Cijfers van wedstrijden) doen hetzelfde.
  De volgorde in de bron blijft de kop vóór de werkbalk, dus een schermlezer en de tab-toets komen de kop eerst tegen.
- **Besluit:** de meta staat onder de naam, nooit ernaast.
  Op de pagina van een speler gaat `Page.Title` met de feiten ernaast weg: de feiten (`PlayerFacts`) staan op elke breedte onder de naam, in de gewone tekstgrootte van de pagina en niet in de kleinere maat van metatekst.
  De terugkeerlink van die pagina staat in een gebied van zijn eigen (`back`, `Page.Back`): een regel over de hele breedte boven het kopblok, en op een telefoon nog boven de naam, op dezelfde afstand als eerst.
- **Besluit:** de seizoenskiezer en de schakelaar blijven in de werkbalk en staan op elke breedte in de kleine maat, op de zeven pagina's met een werkbalk.
  `CompetitionLinks` geeft de schakelaar de kleine maat en laat `compact` weg: de strakke stap komt van de plek (zie _Een strakke stap op een smalle plek_ in `designsysteem/`).
  `SeasonPicker` heeft daarvoor een eigenschap `size`.
- **Besluit:** het beheer verandert niet.
  De 17 werkbalken daar houden hun eigen rij onder de kop (`apps/site/src/beheer/areas.ts`).
- **Waarom:** een eigen rij voor de werkbalk drukt de inhoud naar beneden, en met de bediening in de tweede kolom staat ze altijd op dezelfde plek, ook op pagina's zonder zijkolom.
  Met de bovenkant op de bovenkant van de naam blijft de werkbalk op één plek staan, ook als de naam op twee regels staat.
  Naast de naam wordt het kopblok breder dan zijn kolom, en op die plek staat de werkbalk.
  De werkbalk van het beheer heeft knoppen om op te slaan, een zoekveld en filters, en gaat over de volle breedte.
- **Alternatieven:** de werkbalk onder de kop houden; de kiezer naast de kop in de hoofdkolom (de tweede kolom blijft dan soms leeg); een terugvalrij onder de kop als de werkbalk niet past (de bedieningselementen stapelen en worden strakker); de werkbalk gecentreerd of op de onderkant van de naam; de feiten naast de naam laten op een breed scherm; hetzelfde raster in het beheer.
- **Later:** vervangt de regel uit _De openbare pagina's gebruiken het raster met benoemde gebieden_ (12 november 2026) dat de werkbalk onder de kop staat, en vult _De schakelaar en de seizoenskiezer zijn altijd klein_ (16 november 2026) aan: de pagina's gebruiken de kleine maat nu.
