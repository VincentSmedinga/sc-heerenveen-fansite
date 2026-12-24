# Vijf compacte keuzes krijgen kleinere letters en geen opvulling

- **Datum:** 15 november 2026
- **Besluit:** een compacte `SegmentedControl` of `SegmentedLinks` met vijf of meer keuzes zet de letters op 0,8125 keer de tekst eromheen (13 pixels) en laat de opvulling links en rechts weg (#1282).
  De regel in `segmented-control.css` kijkt met `:has(> :nth-child(5))` of er een vijfde keuze is, dus een component of een pagina hoeft niets door te geven.
  Met vier keuzes of minder verandert er niets.
- **Waarom:** de schakelaar van de competitie krijgt een vijfde keuze, Play-offs.
  Op een telefoon van 390 pixels is een cel ongeveer 72 pixels breed, en het langste label in vet, "Competitie", is dan 73 pixels breed op de maat van de metatekst, dus het woord brak in twee regels.
  Met 13 pixels en zonder opvulling past het op één regel, en de pagina scrolt niet zijwaarts.
- **Alternatieven:** de labels korter maken ("Comp."; een supporter leest het niet); een schakelaar die zijwaarts scrolt (de keuzes zijn dan niet allemaal te zien); een eigenschap voor de maat (dubbel werk, want het aantal keuzes zegt het al).
- **Later:** zie _De keuzes van de schakelaar zijn zo breed als hun tekst_ (16 november 2026): de regel met `:has(> :nth-child(5))` voor de compacte schakelaar is weg.
  De keuzes zijn zo breed als hun tekst en de klasse `hf-segmented-compact` neemt altijd de strakke stap (letters van 13 pixels en 0,5 rem aan weerskanten), voor elk aantal keuzes.
