# Een rustige rijkop houdt geen ruimte voor zeven tekens

- **Datum:** 13 december 2026
- **Besluit:** in een `DataTable` met tekst houdt een rijkop met `quiet` geen ruimte voor zeven tekens (#2072).
  De kop van die kolom breekt niet midden in zijn woord.
  Nu is dat alleen de datum in de tabel met alle hattricks.
- **Waarom:** die tabel was op een telefoon van 390 pixels 339 pixels breed in een vlak van 324.
  De datum breekt al vóór het jaar, dus de ruimte van een seizoen zoals `2025/26` was niet nodig.
  Zo blijven alle kolommen en het sorteren.
- **Alternatieven:** de wedstrijd onder de datum zetten, dat ook op 320 pixels past maar het sorteren op Wedstrijd daar kost.
