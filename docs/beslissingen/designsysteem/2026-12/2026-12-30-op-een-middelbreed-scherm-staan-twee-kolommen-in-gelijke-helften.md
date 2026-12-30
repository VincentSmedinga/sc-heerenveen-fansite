# Op een middelbreed scherm staan twee kolommen in gelijke helften

- **Datum:** 30 december 2026
- **Besluit:** op een scherm van 52 tot 66 rem breed en vanaf 32 rem hoog zijn de twee kolommen van een pagina even breed (#2937).
  - De verdelingen `side` en `narrow-side` zijn daar gelijk aan `equal`, ook in het beheer.
  - `start-side` en `wide-main` veranderen niet.
  - Een smalle lijst met niets ernaast staat in de linkerhelft.
  - Een brede lijst met niets ernaast (`columns="wide-list"`) neemt daar de hele breedte.
  - Op papier verandert niets.
- **Waarom:** de ruimte tussen de kolommen valt dan op de vouw van een opengevouwen telefoon, zonder dat de browser de vouw hoeft te melden.
  De grens van 66 rem is die van de pagina van een wedstrijd.
  De tabel van Stadions wordt in een helft een derde langer en scrolt op 832 pixels zijwaarts.
- **Gevolg:** de hoofdkolom is op die breedtes smaller dan voorheen.
  In het beheer is de ruimte tussen de kolommen 24 pixels, zoals in de rest van het beheer.
- **Hoe:** `layout.css` zet de twee tokens in een media query om.
  De gebieden van een pagina kunnen niet per breedte anders zijn.
  Daarom is `wide-list` een eigen verdeling, met een eigen regel in `page.css`.
- **Alternatieven:** gelijke helften alleen bij een gemelde vouw, maar Safari meldt die niet standaard; de kolommen houden zoals ze zijn.
  Alle lijsten zo laten, of alle lijsten over de hele breedte.
  Het beheer zijn brede kolom laten houden.
