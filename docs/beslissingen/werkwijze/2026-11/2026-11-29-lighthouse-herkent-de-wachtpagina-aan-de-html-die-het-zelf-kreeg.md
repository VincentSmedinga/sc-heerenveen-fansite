# Lighthouse herkent de wachtpagina aan de HTML die het zelf kreeg

- **Datum:** 29 november 2026
- **Besluit:** elke meting laat de CLI bewaren wat ze verzamelde (`--gather-mode` en `--audit-mode`), in een tijdelijke map die de run niet bewaart.
  `scripts/lighthouse.js` leest daaruit de HTML van de pagina, en `isWaitPage` uit `apps/design-system-mcp/scripts/wait-page.js` zegt of het de wachtpagina is (#1737).
  - Een pagina die de wachtpagina kreeg, meet de run op dat apparaat niet nog een keer.
    De andere metingen gaan door, zodat de melding alle geraakte pagina's en apparaten noemt.
  - Slaagt de CLI zonder HTML te bewaren, dan faalt de run meteen: niemand kan dan zeggen welke pagina ze mat.
  - Bij de antwoordtijd herkent `scripts/response-time.js` de wachtpagina aan het antwoord zelf, en stopt het met dat pad.
  - Wat de CLI zegt, gaat regel voor regel door `logLine` uit `log-line.js`, want daarin kan tekst van de host staan.
- **Waarom:** het is het antwoord dat de gemeten browser zelf kreeg, en de regel is dezelfde als bij de controles van de deploys.
  Het rapport van Lighthouse bevat de titel van de pagina niet.
  Een proef met Lighthouse 13.6.0 op een nagemaakte wachtpagina gaf de HTML bij status `200`.
- **Nadeel:** bij een foutstatus (400 of hoger), zoals `503`, bewaart Lighthouse geen HTML.
  De run meldt dan alleen dat de meting faalde, na twee nieuwe pogingen, en bewaart ook geen `lighthouse-metrics`.
  De wachtpagina die we tot nu toe zagen, had status `200`.
- **Alternatieven:** een eigen aanvraag naast de meting (die kan een ander antwoord krijgen en is extra verkeer); de aanvraag met `wsidchk` in het adres zoeken (een onderdeel van de beveiliging dat zonder aankondiging kan veranderen); `--ignore-status-code`, zodat ook een andere status HTML geeft (dan meet Lighthouse elke foutpagina, en moet de run zelf weer over de status beslissen).
