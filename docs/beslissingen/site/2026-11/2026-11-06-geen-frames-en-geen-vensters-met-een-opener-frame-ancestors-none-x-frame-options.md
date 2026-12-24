# Geen frames en geen vensters met een opener: `frame-ancestors 'none'`, `X-Frame-Options: DENY` en COOP `same-origin`

- **Datum:** 6 november 2026
- **Besluit:** de proxy zet drie headers op elk antwoord, op productie en acceptatie: `frame-ancestors 'none'` in de CSP, `X-Frame-Options: DENY` en `Cross-Origin-Opener-Policy: same-origin` (#801).
  Dat geldt voor pagina's, bestanden onder `/_next`, de 404, de feeds en het beheer.
  `frame-src 'self'`, de rest van de CSP en `'unsafe-inline'` blijven zoals ze zijn.
- **Waarom:** het beheer heeft een inlog, en een pagina die in een frame van een andere site kan staan, kan voor clickjacking dienen.
  `same-origin` voor COOP scheidt onze pagina's van vensters van andere sites.
  De site toont zelf geen frames en opent geen vensters, dus niets breekt (gecontroleerd met `git grep`).
  Het Lighthouse-rapport van 6 november 2026 meldde beide ontbrekende headers.
- **Gemeten:** `src/proxy.test.ts` en de rooktest controleren de drie op een pagina, een bestand onder `/_next`, de 404 en een pagina van het beheer.
- **Alternatieven:** alleen voor `/beheer` (verworpen: eenvoudiger en veiliger voor alles, niets frameet ons).
  `X-Frame-Options: SAMEORIGIN` (verworpen: we framen onszelf niet).
  Headers via `.htaccess` of `next.config.ts` (verworpen: de headers staan al in de proxy en blijven op één plek).
- **Let op:** niet in dit besluit: `Strict-Transport-Security`, want HTTPS en zijn headers zijn van de host.
