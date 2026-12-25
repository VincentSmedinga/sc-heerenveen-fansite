# De bronregel van een wedstrijd is een kolom van `matches`

- **Datum:** 9 november 2026
- **Besluit:** de bron van een wedstrijd van de redactie staat in `matches.source_line` (`varchar(255)`), niet in de bron van het verslag (`match_reports.source`) (#970).
  Een check eist de kolom bij de bron `redactie` (`matches_source_line_for_editors`).
  De site toont hem bij de wedstrijd: op de pagina van de wedstrijd en onder de bronvermelding van de pagina Wedstrijden (`listEditorSources`, `EditorSources`).
- **Waarom:** ook een wedstrijd zonder verslag heeft een bron nodig, en de bron van het verslag hoort bij de opstelling en de kaarten, niet bij de uitslag.
  Een kolom is één plaats die elke pagina en elke check kan lezen.
- **Alternatieven:** de bron van het verslag (een wedstrijd zonder verslag zou geen bron hebben); een eigen tabel met bronnen (te veel voor één regel tekst).
- **Later:** zie _Bezoekers zien de bron van een toegevoegde wedstrijd niet meer apart_ (`redactie/`, 25 december 2026): de site toont de bron niet meer, en `listEditorSources` en `EditorSources` zijn weg.
  De kolom en de check blijven.
