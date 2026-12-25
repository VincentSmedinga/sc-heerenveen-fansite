# Antwoordt de app niet, dan toont de webserver de statische pagina `storing.html`

- **Datum:** 3 december 2026
- **Besluit:** antwoordt de app niet, dan toont de webserver een statisch bestand `storing.html` uit de documentroot, via `ErrorDocument` in de `.htaccess` (#1927).
  Het bestand staat op zichzelf en gebruikt het lettertype van het systeem.
  - **Gemaakt, niet geschreven:** `pnpm --filter site error-pages` maakt `apps/site/public/storing.html` uit de kleurtokens en het logo van het designsysteem en uit `public/theme.js` (`src/error-page.ts`).
    `error-page.test.ts` faalt als het bestand in de repository iets anders is dan wat het script maakt, en Prettier slaat het over.
    Serveert de app het bestand zelf, dan krijgt het een uur cache (`errorPageCache` in `src/cache-headers.ts`), net als `theme.js`.
  - **Geen sjabloon:** het bestand is HTML met eigen CSS, buiten de app.
    De regel _Sjablonen bevatten geen HTML, alleen componenten uit het designsysteem_ geldt er niet voor.
  - **Licht en donker:** de kleuren staan als hexwaarden in een `@media (prefers-color-scheme: dark)` en onder `[data-theme='dark']`, zonder `light-dark()`, zodat ook een browser die `light-dark()` niet kent het juiste thema krijgt.
  - **Het woordmerk:** het lettertype van het systeem is breder dan Truculenta.
    Past het langste woord niet naast het schild, dan gaat het woordmerk eronder, en alleen een woord dat breder is dan het scherm breekt.
  - **De deploy:** `acceptance.yml` kopieert alleen dat ene bestand, vóór de herstart, naar het pad in het geheim `DOCUMENT_ROOT`, en raakt de `.htaccess` niet aan.
    De eigenaar zet de regels voor 502, 503 en 504 eenmalig zelf (zie _De storingspagina_ in `docs/acceptatieomgeving.md`).
- **Waarom:** als de app weg is, kan alleen de webserver nog iets tonen.
  Een bestand zonder lettertypes en zonder andere bestanden werkt altijd en blijft klein.
  Op 3 december 2026 toonde de host op acceptatie zo een testbestand, met status 503, toen de app bij het opstarten crashte.
- **Alternatieven:** de kale pagina van de host laten staan.
  Of ook de lettertypes van de site naar de documentroot kopiëren; dat zijn zo'n 150 kB extra bestanden die de deploy moet bijhouden, voor een pagina die bijna niemand ziet.
- **Later:** zie _De deploys van acceptatie en productie delen hun stappen in een eigen actie_: de kopie staat in `.github/actions/deploy`, en productie doet hetzelfde.
