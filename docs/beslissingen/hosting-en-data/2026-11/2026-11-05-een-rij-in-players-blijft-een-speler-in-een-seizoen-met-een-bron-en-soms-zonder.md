# Een rij in `players` blijft een speler in een seizoen, met een bron en soms zonder positie

- **Datum:** 5 november 2026
- **Besluit:** `players` blijft één rij per speler en seizoen.
  Rijen van dezelfde speler horen bij elkaar door `person_id` (#714).
  Een rij heeft een `source` die zegt hoe volledig de bron was, en een positie die leeg mag zijn.
  - **De bronnen:** de lijst `playerSources` in `packages/db` loopt van volledig naar minder volledig: `selectie` (tabel met de hele selectie), `statistieken` (tabel van wie speelde), `engels` (selectie of transfers op de Engelse Wikipedia), `transfers`, `doelpunten` en `wikidata`.
  - **De migratie:** `0042_add_player_source` maakt `position` leeg-toegestaan en voegt `source` toe, verplicht, met `selectie` als standaard.
    Bestaande rijen krijgen `selectie`: dat zijn ze.
    Ze voegt alleen toe of verruimt, en kan opnieuw draaien.
    Terugdraaien op de host: de kolom `source` weghalen, en `position` weer verplicht maken kan alleen zolang geen rij leeg is.
  - **De pagina's:** een speler zonder positie staat niet in de lijst per positie.
    Wat de site met `source` doet, is aan latere issues (#739 en volgende).
- **Waarom:** de projecteigenaar koos dit op 5 november 2026 uit het onderzoek (#676, keuze a).
  Doelpunten en cijfers wijzen al naar `players`, en `person_id` legt de seizoenen aan elkaar.
  Een bron per rij is nodig om te zeggen hoe volledig een seizoen is.
- **Alternatieven:** een rij per persoon met een tabel voor seizoenen (een grotere migratie die `match_goals` en `player_season_stats` raakt).
  De positie verplicht houden en bij een transfer gokken (een gok is erger dan leeg).
- **Later:** zie _Een speler van ons mist soms in `players`, een speler van de tegenstander is alleen een naam_: `playerSources` heeft sinds 7 november 2026 ook `verslag`.
- **Later:** de oude wedstrijden (1990 tot 2007) maken sinds 8 november 2026 rijen met de bron `verslag` zonder rugnummer, positie, pagina en persoon; zie _Een oude speler is een rij in `players`, nog zonder persoon_.
- **Later:** `playerSources` heeft sinds 10 november 2026 ook `redactie`, voor een speler die de redactie in het beheer toevoegt; zie _Een persoon van de redactie mag zonder Wikipedia-pagina, en `redactie` is de laatste bron van een speler_.
- **Later:** `players` heeft sinds 9 november 2026 ook `country`, de landcode van twee letters van de vlag in de selectietabel (migratie `0054_add_player_country`); zie _Het land van een speler komt als landcode uit de vlag in de selectietabel_ in `importer/`.
- **Later:** de bron `doelpunten` krijgt sinds 10 november 2026 ook een doelpuntenmaker met een eigen pagina die de import van de wedstrijden als speler maakt; zie _Een doelpuntenmaker met een eigen pagina wordt een speler van het seizoen_ in `importer/`.
- **Later:** de opgeslagen bron `verslag` heet sinds 30 december 2026 `wedstrijdgegevens` (#2940).
  Zie _Ook opgeslagen waarden die niemand ziet, krijgen de nieuwe naam_.
