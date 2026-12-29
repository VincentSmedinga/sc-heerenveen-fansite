# De tabellen van de wedstrijdgegevens krijgen in één keer hun nieuwe naam

- **Datum:** 29 december 2026
- **Besluit:** een migratie hernoemt `match_reports` naar `match_records`, `match_unreported_cards` naar `match_unrecorded_cards` en `match_reported_assists` naar `match_source_assists`, zonder tussentijd met beide namen (#2919).
  De vreemde sleutels, indexen en controles die de oude namen droegen, krijgen de nieuwe.
  Zo heet elke tabel zoals de code haar noemt.
  De importer heet voor deze gegevens `--match-records`.
- **Waarom:** een deploy vervangt de hele app en maakt eerst een dump.
  Een mislukte pagina of import in die paar seconden kan geen kwaad.
- **Alternatieven:** eerst views met de oude namen, en die later verwijderen.
