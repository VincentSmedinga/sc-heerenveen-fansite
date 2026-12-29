# Een weggelaten cijfer in de tweede of derde kolom van `TopScorersTable` is een streepje

- **Datum:** 29 december 2026
- **Besluit:** laat een rij `second` of `third` weg, terwijl de tabel die kolom heeft, dan staat er een rustig streepje (#2847).
  Een schermlezer hoort "niet bekend".
  - Het streepje heeft de tweede tekstkleur en is ook in de derde kolom niet vet.
- **Waarom:** onbekend is nooit nul.
  Zo werkt het ook in `PlayerFiguresTable`: een cijfer dat we niet kennen, laat de pagina weg.
- **Gevolg:** een pagina die 0 bedoelt, geeft 0.
- **Alternatieven:** een eigen waarde zoals `null` voor onbekend, met weglaten als 0 (dan staat er bij een vergeten waarde een 0 die we niet weten).
