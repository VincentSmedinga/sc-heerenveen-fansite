# Een deel van de tweede regel is een rij van zijn inhoud en de punt, voor beide lijsten

- **Datum:** 14 december 2026
- **Besluit:** de tweede regel van een wedstrijd staat in één component van de site, `MetaLine`, voor "Tegen ons" en voor "Toon de wedstrijden" bij Matchwinnaars (#2096).
  Elk deel is een `Text` met `display: inline-flex` in zijn `style`: de inhoud en daarachter de punt.
- **Waarom:** een naam met een link is een eigen blok, en de browser mag daarachter altijd afbreken.
  Met `inline-block` stond de punt na een lange naam alleen op een regel.
  Een rij van twee houdt de punt naast de laatste regel van de naam.
- **Alternatieven:** `white-space: nowrap` om het deel (een naam zo breed als de regel steekt dan uit); de link van `PlayerName` anders maken in het designsysteem (dat raakt elke naam met een link); de regel twee keer schrijven.
- **Later:** sinds 27 december 2026 is een deel geen rij met de punt erachter meer: `MetaLine` gebruikt `DotLine`; zie _Geen regel begint of eindigt met een middenpunt_ in `designsysteem/`.
