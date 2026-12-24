# De controle van de statische bestanden is een script in Node

- **Datum:** 29 november 2026
- **Besluit:** de stap _Check ds.heerenveen.org_ voert `apps/design-system-mcp/scripts/check-storybook.js` uit, zonder dependencies, in plaats van shell met `curl` en `jq`.
  - Ze eist per bestand een `200` en dezelfde JSON als in de build, probeert dat tot 60 seconden, volgt geen doorverwijzing en vraagt het bestand zonder compressie.
  - Een mislukte poging toont de reden, de status, `content-type`, `server` en het adres van een doorverwijzing.
    Faalt de stap, dan toont ze ook de eerste 500 tekens van het laatste antwoord, met `/home/<naam>` als `/home/…`.
  - Wat de host stuurde, gaat door `logLine`: het wordt één regel, zonder stuurtekens en zonder `::` of `##[`, die GitHub Actions als opdracht leest.
    `check.js` doet dat ook.
  - De workflow haalt de scripts op voordat ze iets kopieert, want deze controle draait tussen de twee kopieën.
- **Waarom:** een test kan nu tonen dat het log de gegevens van het antwoord houdt, en dat het antwoord geen opdracht wordt.
  `check.js` is al zo'n script.
- **Nadeel:** het verzoek komt van `fetch` van Node en niet van `curl`, dus de headers van het verzoek verschillen iets.
- **Later:** sinds 29 november 2026 gaan ook cookies uit wat de host stuurde, en staan `redact` en het inkorten bij `logLine` in `log-line.js`; zie _De controle van de bronnenpagina is een script in Node_.
- **Later:** zie _Eerst allebei kopiëren, dan controleren_ (29 november 2026): deze controle draait na beide kopieën.
  De workflow haalt de scripts nog steeds op voordat ze iets kopieert.
- **Alternatieven:** de shell houden en het antwoord met `curl --dump-header` loggen (dan test niets de lus, of de test moet shell uit het YAML-bestand knippen en een minuut wachten); `::stop-commands::` rond de uitvoer (het antwoord blijft dan wel stuurtekens en eigen regels in het log zetten).
