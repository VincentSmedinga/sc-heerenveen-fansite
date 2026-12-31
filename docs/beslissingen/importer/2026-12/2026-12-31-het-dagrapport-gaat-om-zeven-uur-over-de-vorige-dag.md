# Het dagrapport gaat om 07:00 over de vorige dag, ook als er niets te melden is

- **Datum:** 31 december 2026
- **Besluit:** de eerste run van de importer vanaf 07:00 Nederlandse tijd mailt over de vorige kalenderdag (#3029).
  Een dag met alleen nullen geeft ook een mail.
  Een mislukte mail probeert een latere run die dag opnieuw, en een gemiste dag wordt niet ingehaald.
- **Waarom:** een hele dag is compleet, en een mail die uitblijft laat zien dat er iets kapot is.
- **Alternatieven:** om 23:00 over de laatste 24 uur.
  Alleen mailen als er nieuws is.
