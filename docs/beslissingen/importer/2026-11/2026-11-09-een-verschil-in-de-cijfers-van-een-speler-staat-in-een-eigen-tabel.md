# Een verschil in de cijfers van een speler staat in een eigen tabel

- **Datum:** 9 november 2026
- **Besluit:** een verschil tussen de doelpunten van een speler in de selectietabel en die uit de wedstrijden of de verslagen wordt een rij in `player_stat_differences`, met de migratie `0060_add_player_stat_differences` (#974).
  De rij heeft de speler, het seizoen, de competitie, waarmee is vergeleken en de twee getallen.
  - De import vergelijkt na elke lezing van de selectie, met de wedstrijden en met de verslagen (`comparePlayerGoals` in `@fansite/db/player-stat-differences`).
    Het beheer vergelijkt met de verslagen als de redactie een verslag als `klaar` opslaat.
  - Hetzelfde verschil komt er één keer, een verschil met andere getallen vervangt het oude, en een verschil dat weg is sluit zichzelf.
  - De redactie beslist op `/beheer/kwaliteit/<seizoen>/spelerscijfers`, met een reden, en de pagina Kwaliteit linkt erheen.
    Overnemen zet het getal van de wedstrijden of de verslagen in `player_season_stats`.
    `table_goals` onthoudt wat de tabel van Wikipedia toen zei: zolang die hetzelfde zegt, laat de import het getal van de redactie staan.
    Houden laat de tabel zoals hij is.
    Een verschil dat de redactie afwees, komt niet terug zolang de twee getallen gelijk blijven.
  - Het besluit staat in het logboek van het beheer als `player.stats-take-over` of `player.stats-keep`.
    De waarschuwing van de import en de regel `player.stats-differ` vervallen.
- **Waarom:** `match_changes` hangt aan één wedstrijd, en de doelpunten van een speler in een seizoen horen bij geen enkele wedstrijd.
  Zonder `table_goals` schreef de volgende lezing van de selectie het oude getal terug, een uur na het besluit.
- **Alternatieven:** `match_changes` met een lege wedstrijd (de rij verliest dan zijn betekenis, en elk scherm moet die uitzondering kennen); het besluit alleen vastleggen en de tabel nooit aanpassen (overnemen en houden doen dan hetzelfde); de waarschuwing houden naast de rij (twee plekken voor hetzelfde nieuws).
- **Later:** de pagina staat sinds 16 november 2026 op `/beheer/spelers/kwaliteit/spelerscijfers/<seizoen>`, en de pagina Kwaliteit bestaat voor de spelers niet meer (#1305).
