# De database bewaart alleen "geen assist", in een kolom van match_goals

- **Datum:** 25 december 2026
- **Besluit:** `match_goals.no_assist` is waar als de redactie "Geen assist" koos (#2300).
  Leeg en niet waar betekent onbekend.
  De imports zetten de kolom nooit en geven zo'n doelpunt nooit een assist.
- **Waarom:** de bestaande doelpunten hoeven niet te worden omgezet.
  Geen bron zegt dat er geen assist was.
- **Alternatieven:** een kolom met drie waarden.
- **Later:** sinds 29 december 2026 is `no_assist` ook waar bij een strafschop en een eigen doelpunt die de redactie opslaat (#2842); zie _De site zet de assist van een strafschop of eigen doelpunt zonder waarschuwing op "Geen assist"_ in `site/`.
