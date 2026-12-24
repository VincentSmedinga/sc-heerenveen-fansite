# Een schermlezer hoort alleen doelpunten en het einde van de wedstrijd

- **Datum:** 8 november 2026
- **Besluit:** een beleefde regel met `role="status"` staat er al bij het laden en blijft leeg.
  Bij een nieuw doelpunt zegt ze "Doelpunt sc Heerenveen. Stand 1–0, 23e minuut.", bij het einde "Einde van de wedstrijd. Eindstand 2–1."
  Een kaart, een wissel of een verversing zonder nieuws zegt niets, en de eerste keer laden ook niet.
  De pagina zet de zinnen en het aantal doelpunten in een verborgen regel (`data-live-state`), en `LiveRefresh` vergelijkt die met die van het antwoord.
- **Waarom:** elke minuut een melding is ruis; een doelpunt is wat iemand wil weten (WCAG 4.1.3).
- **Alternatieven:** alles voorlezen wat verandert; de hele pagina opnieuw laten voorlezen.
