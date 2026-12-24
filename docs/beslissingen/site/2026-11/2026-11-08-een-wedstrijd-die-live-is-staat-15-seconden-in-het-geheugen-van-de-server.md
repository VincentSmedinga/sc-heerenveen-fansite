# Een wedstrijd die live is, staat 15 seconden in het geheugen van de server

- **Datum:** 8 november 2026
- **Besluit:** `getPublicReports` leest het huidige seizoen opnieuw na 15 seconden zolang het een wedstrijd heeft die live is (`liveSeasonPeriod` in `report-data.ts`), en anders na 5 minuten.
  Andere wedstrijden en seizoenen houden hun periode.
- **Waarom:** een doelpunt moet binnen een halve minuut op de pagina staan, en 15 seconden houdt de database rustig bij veel bezoekers.
- **Alternatieven:** voor alle pagina's 15 seconden (veel meer lezingen voor niets); een doelpunt dat de cache meteen leegt (werkt niet als er meer processen zijn).
