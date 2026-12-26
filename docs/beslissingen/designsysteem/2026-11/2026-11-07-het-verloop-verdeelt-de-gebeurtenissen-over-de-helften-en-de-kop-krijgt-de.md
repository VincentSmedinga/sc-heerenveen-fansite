# Het verloop verdeelt de gebeurtenissen over de helften, en de kop krijgt de doelpuntenmakers per club

- **Datum:** 7 november 2026
- **Besluit:** `MatchTimeline` zet de gebeurtenissen in drie blokken: "Eerste helft", "Tweede helft" en, met `extraTime`, "Verlenging".
  De helft volgt uit de minuut: tot en met 45 (ook 45+x) is de eerste helft, 46 tot en met 90 (ook 90+x) de tweede, en alles daarna verlenging.
  Zonder `extraTime` blijft een minuut na 90 in de tweede helft.
  De blokken staan naast elkaar vanaf 40 rem, gemeten aan de plek waar het verloop staat en niet aan het scherm, en verlenging staat er over de volle breedte onder.
  Een blok zonder gebeurtenissen zegt "Niets wat we bijhouden.".
  Elk blok is een genummerde lijst met een naam, onder een kop van `headingLevel` (standaard 3).
  `MatchHeader` krijgt `scorersFor` en `scorersAgainst`: per doelpunt de naam, de minuut, de blessuretijd en of het een strafschop of een eigen doelpunt was.
  Een eigen doelpunt staat bij de club die het doelpunt krijgt, met "(e.d.)", en een strafschop met "(str.)".
  Een schermlezer hoort de afkortingen uitgeschreven.
  De kop toont de uitkomst als pil ("Gewonnen", "Verloren", "Gelijkspel", na de strafschoppen als die er waren), en de regel eronder is "Na verlenging (na 90 minuten 1–1)" of "Na strafschoppen 5–4 (na verlenging 1–1)".
  Op een telefoon staan de naam en de doelpunten van een club op één regel, en vanaf 40 rem de namen links en rechts met de uitslag groot in het midden.
  De eigenschappen die er al waren (`afterNinetyFor`, `penaltiesFor` en de rest) houden hun naam.
- **Waarom:** de pagina van #831 en de stories blijven werken tot #850 de pagina bouwt, en een eigen doelpunt moet bij het team staan dat het doelpunt krijgt, zoals de uitslag het telt.
- **Alternatieven:** de helft als eigenschap van elke gebeurtenis (de pagina moet dan zelf de minuut uitzoeken), en de doelpuntenmakers uit de gebeurtenissen van het verloop halen (`MatchHeader` kent het verloop niet).
- **Later:** zie _De minuut van een doelpunt of een gele kaart mag onbekend zijn, die van een rode kaart niet_ in `hosting-en-data/` (8 november 2026): een gebeurtenis zonder minuut staat in een vierde blok, _Minuut onbekend_, onder de andere, en `MatchHeader`, `Match`, `MatchSubstitutes` en `PitchPlayer` laten de minuut dan weg.
- **Later:** 29 november 2026 (#1718): "(e.d.)" en "(str.)" zijn "e.d." en "str." zonder haakjes, en de minuut staat vóór de naam, zie _De doelpuntenmakers boven de score volgen de doelpuntenregel_.
- **Later:** 23 december 2026 (#2452): de helften staan niet meer elk in een eigen kolom, maar lopen samen in twee even hoge kolommen, en de kop krijgt een regel en kan zonder feiten, zie _De kop van een wedstrijd is laag, met een regel boven de uitslag_ en _Het verloop loopt in twee even hoge kolommen_.
- **Later:** zie _De doelpunten in de kop van een wedstrijd gaan onder de naam als ze niet passen_ (26 december 2026): op een smalle plek staan de naam en de doelpunten van een club op één regel, behalve als het langste woord van de naam dan niet past.
