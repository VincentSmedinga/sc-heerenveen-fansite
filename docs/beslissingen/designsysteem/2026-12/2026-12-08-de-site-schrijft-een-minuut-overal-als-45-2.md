# De site schrijft een minuut overal als 45+2’

- **Datum:** 8 december 2026
- **Besluit:** de site schrijft een minuut als `45+2’`, met de gekrulde apostrof na de blessuretijd, en zonder blessuretijd als `60’` (#2021).
  Dat geldt voor Verloop, `MatchHeader`, de regel met doelpuntenmakers van `Match`, de wissels, het veld met zijn verborgen zin, en de gebeurtenissen van het live verslag in Beheer (`describeMinute`).
  Het geldt ook voor de doelpunten als regel in Beheer (`describeEntryGoals`): bij een wedstrijd met een verslag en bij de wijzigingen die de importer tegenhoudt.
  De importer vergelijkt die regels met wat hij heeft opgeslagen.
  Daarom zet migratie `0125_curly_goal_minutes` de opgeslagen regels van doelpunten om, in `match_changes` en `match_edits`, zodat een oude wijziging niet als nieuwe terugkomt.
  Wat al in het logboek van Beheer staat, verandert niet.
  De Engelse regel van een hele wedstrijd die de importer opslaat (`describeState`), houdt de rechte apostrof: die is Engels en voor het log van de importer.
  De bronnen die de importer leest, houden hun eigen schrijfwijze: dat is invoer.
- **Waarom:** vier schrijfwijzen voor hetzelfde ding zijn onrustig, en `45’+2` leest als twee getallen.
  `45+2’` is de vorm die Verloop en `MatchHeader` al hadden.
- **Alternatieven:** elke plek houdt haar eigen schrijfwijze; overal een rechte apostrof.
- **Later:** 13 december 2026 (#2035): dit geldt ook voor de wedstrijden onder een doelpuntenmaker en voor de momenten op de pagina van een speler, die nog `′` gebruikten.
