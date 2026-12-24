# `MatchNeighbours` toont de uitslag als `ShortMatch`

- **Datum:** 13 december 2026
- **Besluit:** de uitslag van de vorige en de volgende wedstrijd in `MatchNeighbours` is een `ShortMatch` zonder eigen link: de link om de regel blijft die van `MatchNeighbours` zelf, met de pijl.
  - **Volgorde:** de thuisclub staat eerst, zoals overal waar een uitslag staat.
    Bij een uitwedstrijd begint hij met de doelpunten van de tegenstander: "Testdorp FC uit 3–0" na een 0–3.
    Daarvoor stond hij vanuit ons gezien.
  - **Strafschoppen:** `ShortMatch` krijgt de eigenschappen `penaltiesFor` en `penaltiesAgainst`, allebei of geen.
    De uitkomst en de kleur volgen dan de strafschoppen, zoals bij `Match`.
    De regel toont de stand na de verlenging; een schermlezer hoort ook de strafschoppen ("na strafschoppen 5 tegen 4").
  - **Zonder uitslag:** een wedstrijd zonder uitslag blijft zoals hij was: de datum of een woord, zonder kleur.
  - De klasse `hf-match-neighbours-score` bestaat niet meer.
- **Later:** 14 december 2026: na strafschoppen toont de regel ook de stand daarvan (zie _`ShortMatch` toont na strafschoppen ook de stand van de serie_).
- **Waarom:** de uitslag in een korte regel was een tweede uitvoering van wat `ShortMatch` doet, met een andere volgorde en andere verborgen woorden.
  Eén onderdeel houdt de volgorde en de woorden overal gelijk.
- **Alternatieven:** de uitslag vanuit ons gezien houden (twee volgordes op één site); `MatchNeighbours` bij een shoot-out zijn eigen regel laten (dan blijft de dubbele code).
