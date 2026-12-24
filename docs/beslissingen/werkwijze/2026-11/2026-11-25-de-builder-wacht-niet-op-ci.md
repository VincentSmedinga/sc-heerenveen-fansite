# De Builder wacht niet op CI

- **Datum:** 25 november 2026
- **Besluit:** de Builder leest CI één keer.
  Wat daarna rood wordt, komt terug via de Coördinator, die voor het samenvoegen kijkt, of via Auto-fix als de projecteigenaar dat aanzet.
- **Waarom:** de app staat niet toe dat een sessie CI met `gh` blijft volgen.
- **Alternatieven:** `gh pr checks --watch`; de uitkomst is dan eerder bekend, maar sessies kunnen het weigeren.
- **Later:** zie _Agents openen pull requests vanaf het account van de projecteigenaar_ (29 november 2026): de Builder zet Auto-fix nu zelf aan; hij leest CI nog steeds één keer en wacht niet.
