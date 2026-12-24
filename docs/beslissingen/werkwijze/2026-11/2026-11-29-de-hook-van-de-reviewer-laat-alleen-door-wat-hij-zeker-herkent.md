# De hook van de reviewer laat alleen door wat hij zeker herkent

- **Datum:** 29 november 2026
- **Besluit:** de hook leest een opdracht voor `git` en `gh` woord voor woord, zoals de shell die doorgeeft.
  - Tekens die de shell zelf uitwerkt, staan tussen aanhalingstekens, anders blokkeert de hook de opdracht.
  - De reviewer leest met `gh` alleen van github.com.
    Een andere repository heet `owner/naam`, met of zonder `github.com/` ervoor.
  - De opdrachten van `pnpm` vergelijkt de hook als hele tekst, zoals eerst.
- **Waarom:** de hook kan alleen beoordelen wat hij zelf ziet.
  `gh` kent veel schrijfwijzen voor een repository, dus noemen we de goede en niet de foute.
- **Nadeel:** een pad met vierkante haken, zoals dat van een dynamische pagina, vraagt aanhalingstekens.
- **Alternatieven:** de opdracht als tekst blijven vergelijken met een patroon, of de verkeerde schrijfwijzen opsommen.
  Beide missen al snel een vorm.
- **Later:** zie _De reviewer komt uit de plugin_ (29 november 2026): deze hook is weg; de bewaking van de plugin leest `git` en `gh` op dezelfde manier, en de opdrachten van `pnpm` staan in `.claude/reviewer-commands.json`.
