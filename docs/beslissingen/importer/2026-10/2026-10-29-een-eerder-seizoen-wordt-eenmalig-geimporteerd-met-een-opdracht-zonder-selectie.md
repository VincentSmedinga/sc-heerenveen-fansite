# Een eerder seizoen wordt eenmalig geïmporteerd met een opdracht, zonder selectie

- **Datum:** 29 oktober 2026
- **Besluit:** `pnpm run import:season <seizoen>` importeert de wedstrijden, doelpunten, stand en bronpagina's van een afgelopen seizoen, zoals `2025/26`.
  De opdracht gebruikt dezelfde fetcher, controles en opslag als de uurlijkse import, in één transactie, en kost drie verzoeken aan Wikipedia.
  De uurlijkse import blijft het lopende seizoen lezen, en `pnpm run import:status` gaat over het lopende seizoen.
  De selectie van een eerder seizoen komt er niet bij, dus die doelpunten hebben geen `player_id`.
- **Waarom:** een afgelopen seizoen verandert niet meer, dus elk uur lezen kost verzoeken aan Wikipedia zonder winst.
  Een aparte opdracht met een controle op het seizoen houdt het lopende seizoen veilig: de opdracht weigert het lopende en een toekomstig seizoen, voordat ze iets vraagt of schrijft.
  De vergelijking met het vorige seizoen (#413) heeft de selectie niet nodig, en `players` is een begrip van nu.
- **Gevolg:** op de host draait de opdracht uit hetzelfde bestand als de uurlijkse import, met `import.mjs --season 2025/26`, zodat de host geen tweede bestand nodig heeft.
  Zonder die optie doet het bestand niets anders dan voorheen.
  De opdracht neemt de lock van de import, dus ze loopt nooit naast een run van cron.
  Ze schrijft wel de rij van dat seizoen in `match_imports`, maar de status en de waarschuwingen tellen alleen het lopende seizoen, zodat een seizoen dat niet wordt ververst nooit als ongezond meetelt.
- **Alternatieven:** de uurlijkse import ook het vorige seizoen laten lezen (verzoeken zonder reden, en een seizoen dat ongezond kan worden).
  Een parameter van `pnpm run import` zelf (een foutje met de opdracht raakt dan de uurlijkse run).
  Ook de selectie van 2025/26 importeren (nodig voor spelers bij doelpunten, maar niet voor deze vergelijking).
- **Later:** de selectie van eerdere seizoenen wordt onderzocht in `docs/onderzoek-spelers-sinds-1990.md` (#676).
  Er is nog niets gekozen, dus dit besluit blijft gelden tot de projecteigenaar kiest.
- **Later:** zie _De selectie van eerdere seizoenen komt in een eerste versie met gaten, en een tweede lezing haalt niemand weg_.
  Een eerder seizoen kan sinds 6 november 2026 wel een selectie hebben, met `pnpm run import:squad <seizoen>`.
  Het uitgangspunt "de selectie van een eerder seizoen komt er niet bij" geldt dus niet meer, en de doelpunten van een eerder seizoen krijgen hun `player_id` bij de volgende `import:season`.
- **Later:** zie _Een wijziging van Wikipedia krijgt een betrouwbaarheid, en een verdachte wijziging wacht_.
  Een seizoen dat al in de database staat, verandert niet zomaar meer: een verschil dat iets overschrijft wacht bij een tweede lezing tot een mens besluit (`pnpm run import:changes`) of tot de opdracht het na zeven dagen weer leest.
  Een eerste lezing en een lezing zonder verschil werken zoals hier staat.
- **Later:** zie _Het seizoen dat net voorbij is, wordt tot 1 september nog elke week gelezen_ (9 november 2026): de uurlijkse import leest in juli en augustus ook het vorige seizoen, één keer per week.
  Het alternatief "de uurlijkse import ook het vorige seizoen laten lezen" is daarmee voor twee maanden gekozen; de status en de mail gaan nog steeds alleen over het lopende seizoen.
- **Later:** `import:season` leest nog steeds geen selectie, maar maakt sinds 10 november 2026 wel een speler van een doelpuntenmaker van ons met een eigen pagina; zie _Een doelpuntenmaker met een eigen pagina wordt een speler van het seizoen_.
