# De links van de kwaliteitspagina's staan bij elkaar onder de titel

- **Datum:** 23 december 2026
- **Besluit:** de links naar andere lijsten staan niet meer los boven of onder de tabellen (#2425, onderdeel van #2421).
  De rij is `linkRow` in `src/beheer/link-row.ts`.
  - **Wedstrijden:** de link terug staat boven de titel, en onder de inleiding de link "Afwijkende formaties".
  - **Een seizoen:** onder "Vorig seizoen · Volgend seizoen · Alle kolommen" staan de verschillen in spelerscijfers en spelersgegevens op één rij.
  - **Een letter:** onder de rij letters staan "Linie en land" en "Namen die op elkaar lijken" op één rij.
  - Een rij zonder links wordt niet getoond, en de tabellen houden de volle breedte.
- **Waarom:** onder een lange tabel vind je een link niet, en tussen de titel en de tabel staat hij op een vaste plek.
  De regel voor alle pagina's staat in _Elke pagina van het beheer volgt dezelfde indeling_.
- **Alternatieven:** een zijkolom naast een brede tabel; een kaart met de links boven de tabel.
