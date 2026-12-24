# De dump is `mysqldump` met het wachtwoord in een optiebestand, in één bestand dat cron en de eigenaar draaien

- **Datum:** 26 oktober 2026
- **Besluit:** `packages/db/backup.mjs` is één bestand zonder `node_modules` dat `assemble` maakt, zoals de importer en `admin.mjs`.
  Het heeft twee opdrachten: `backup` (dump en opruimen) en `restore <bestand>`.
  Het start `mysqldump` en `mysql` van de host, en krijgt `DATABASE_URL` uit hetzelfde bestand als de importer, met `BACKUP_FOLDER` erbij.
  Het wachtwoord gaat in een optiebestand (`--defaults-extra-file`) met rechten voor alleen het account, in een eigen tijdelijke map die na afloop weggaat.
  Een dump op aanvraag is dezelfde opdracht `backup`, die met code 1 stopt als de dump mislukt.
- **Waarom:** `mysqldump` is het gereedschap dat MariaDB zelf voor een dump levert, en een dump die het niet maakt, zouden we moeten bewijzen.
  Zelf een dump schrijven (`SHOW CREATE TABLE` en `INSERT`-regels in Node) heeft geen programma op de host nodig, maar moet binaire waarden, tekensets, `foreign keys` en tijden zelf goed krijgen.
  Een opdrachtregel met het wachtwoord (`-p…`) laat het zien aan elk account op de host (`ps`).
  De omgevingsvariabele `MYSQL_PWD` staat bij de MySQL-clients als verouderd.
  Eén bestand voor beide opdrachten houdt het laden van de instellingen en het optiebestand op één plek, en een workflow roept het zonder pnpm aan.
- **Nadeel:** de host moet `mysqldump` en `mysql` hebben.
  Dat is niet bevestigd: `docs/back-ups.md` zegt hoe de eigenaar het controleert, en `MYSQLDUMP_COMMAND` en `MYSQL_COMMAND` wijzen naar een ander pad.
- **Alternatieven:** een dump in Node zelf schrijven; `MYSQL_PWD` of `-p` voor het wachtwoord; de dump aan de host overlaten met de back-up van mijn.host (die we niet kunnen testen); een eigen bestand met instellingen voor de back-up (een tweede plek voor het wachtwoord).
