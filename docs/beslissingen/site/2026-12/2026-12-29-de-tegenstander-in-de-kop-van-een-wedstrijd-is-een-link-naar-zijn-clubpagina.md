# De tegenstander in de kop van een wedstrijd is een link naar zijn clubpagina

- **Datum:** 29 december 2026
- **Besluit:** de naam van de tegenstander in de kop van een wedstrijd is een link naar `/tegenstanders/<club>`.
  `MatchHeader` krijgt daarvoor `opponentHref`; "sc Heerenveen" blijft gewone tekst.
  De link heet zoals de club.
  Een club zonder pagina, of een lijst met clubs die niet te lezen is, geeft geen link.
  Het voorbeeld van een verslag in het beheer krijgt geen link.
- **Waarom:** een bezoeker zoekt de club bij zijn naam, en er komt geen regel bij.
  Zoekmachines vinden de clubpagina zo ook vanaf de wedstrijd.
  Met dezelfde regel als de clubpagina zelf (`isClubSlug`) ontstaat er geen dode link.
- **Alternatieven:** een regel "Alles over …" in de kaart Gegevens; een link bij de wissels van de tegenstander.
