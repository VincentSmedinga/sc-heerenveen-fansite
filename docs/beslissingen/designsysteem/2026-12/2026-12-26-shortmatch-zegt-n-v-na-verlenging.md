# `ShortMatch` zegt "n.v." na verlenging

- **Datum:** 26 december 2026
- **Besluit:** `ShortMatch` krijgt `extraTime`: achter de uitslag staat "n.v.", en een schermlezer hoort "na verlenging" (#2643).
  - Na strafschoppen staat er alleen "n.s." voor het oog, zoals bij `Match`; de schermlezer hoort beide.
  - `linkContext` zijn woorden die alleen een schermlezer hoort, binnen de link, zoals "1.000e wedstrijd" (Mijlpalen) of "KNVB Beker 2008/09" (Beker).
  - `CareerTimeline` krijgt per moment de eigenschappen van `ShortMatch` (`match`) in plaats van een titel en een adres.
  - Een rij van een `DataTable` met tekst krijgt `display`, zoals een rij met cijfers die al had: de kop van de rij is dan de `ShortMatch`.
- **Waarom:** de kaart op Beker toonde "n.v." al, en die kennis mag niet verdwijnen.
  Twee regels met dezelfde club en uitslag moeten voor een schermlezer te onderscheiden blijven.
- **Alternatieven:** "n.v." weglaten; "n.v." los achter de regel; de link zelf om `ShortMatch` heen zetten.
