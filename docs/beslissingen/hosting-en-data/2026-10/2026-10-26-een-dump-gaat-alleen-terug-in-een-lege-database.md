# Een dump gaat alleen terug in een lege database

- **Datum:** 26 oktober 2026
- **Besluit:** `restore` weigert een database met tabellen, voordat hij iets schrijft, en meldt na afloop hoeveel tabellen er staan.
  De dump heeft geen `DROP TABLE` en geen `CREATE DATABASE` (`--skip-add-drop-table`, zonder `--databases`).
  Wie terugzet, maakt eerst een nieuwe lege database en wijst `DATABASE_URL` van de app daarheen.
- **Waarom:** terugzetten bovenop bestaande tabellen kan gegevens overschrijven of mengen zonder dat iemand het ziet.
  In een nieuwe database blijft de oude, kapotte staan om in te kijken.
  Zonder `CREATE DATABASE` kan de dump naar elke database, ook die met een andere naam van DirectAdmin.
- **Nadeel:** de eigenaar maakt een database en past `DATABASE_URL` op twee plekken aan (DirectAdmin en het bestand voor de import).
  Dat staat uitgeschreven in `docs/back-ups.md`.
- **Alternatieven:** de tabellen vooraf laten wegvallen (`DROP TABLE`, een fout met grote gevolgen); terugzetten in een niet-lege database met `--force` (kan half werk achterlaten).
