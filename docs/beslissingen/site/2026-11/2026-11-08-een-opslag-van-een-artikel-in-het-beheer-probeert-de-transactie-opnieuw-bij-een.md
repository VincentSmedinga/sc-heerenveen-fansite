# Een opslag van een artikel in het beheer probeert de transactie opnieuw bij een deadlock

- **Datum:** 8 november 2026
- **Besluit:** `createArticle` en `saveArticle` draaien hun transactie via `retryOnDeadlock` (`apps/site/src/beheer/retry-deadlock.ts`).
  Bij `ER_LOCK_DEADLOCK` (1213) probeert die de hele transactie opnieuw, in totaal vijf keer.
  Elke andere fout gaat meteen door.
  Na de laatste poging gaat ook de deadlock door.
  De andere opslagen in het beheer hebben geen unieke sleutel die bij gelijktijdige opslagen beslist, dus alleen de artikelen gebruiken de hulpfunctie (#933).
  **Later:** 8 november 2026 (#907): ook het bijhouden van een verslag tijdens de wedstrijd gebruikt `retryOnDeadlock`, omdat daar meerdere redacteuren tegelijk schrijven.
- **Waarom:** MariaDB kan bij gelijktijdige inserts op dezelfde unieke sleutel een deadlock geven en raadt zelf aan opnieuw te proberen.
  De nieuwe poging ziet de rij van de winnaar en geeft de gewone uitkomst: het adres bestaat al.
  Zonder dit kreeg een redacteur een foutpagina.
- **Alternatieven:** de test minder gelijktijdig maken (verbergt de fout); een slot op de tabel (trager, en een deadlock blijft mogelijk).
- **Later:** 2 januari 2027 (#3096): ook de limiet op inloglinks gebruikt `retryOnDeadlock`; zie _De limiet op inloglinks zoekt oude rijen eerst op en probeert na een deadlock opnieuw_.
