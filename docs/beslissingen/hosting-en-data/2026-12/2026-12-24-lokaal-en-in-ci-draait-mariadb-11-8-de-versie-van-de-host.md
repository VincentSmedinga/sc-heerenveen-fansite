# Lokaal en in CI draait MariaDB 11.8, de versie van de host

- **Datum:** 24 december 2026
- **Besluit:** `compose.yaml` en de workflows gebruiken `mariadb:11.8`, en blijven op die reeks tot de host verandert.
  De lokale database krijgt een nieuw volume, `mariadb-11.8-data`.
  Dependabot houdt de image in `compose.yaml` en in de services van de workflows niet bij, dus we werken die met de hand bij.
- **Waarom:** de host draait MariaDB 11.8.10, gezien in phpMyAdmin op 24 december 2026, en onze tests moeten toetsen wat live draait.
  Een volume dat 11.8 heeft geopend, kan niet terug naar 10.11.
  Met een nieuwe naam start een branch met de oude `compose.yaml` gewoon de oude database.
- **Gevolg:** wie al gegevens in 10.11 heeft, zet ze eenmalig over (zie _Overstappen van 10.11 naar 11.8_ in `packages/db/README.md`).
  Een dump van 10.11 is op 11.8 terug te zetten.
- **Alternatieven:** op 10.11 blijven, wat verschillen pas na een deploy laat zien.
  Of hetzelfde volume bijwerken, wat sneller is maar niet terug te draaien.
