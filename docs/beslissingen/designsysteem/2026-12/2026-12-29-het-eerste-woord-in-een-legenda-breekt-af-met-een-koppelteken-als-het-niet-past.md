# Het eerste woord in een legenda breekt af met een koppelteken als het niet past

- **Datum:** 29 december 2026
- **Besluit:** het icoon en het eerste woord van een kolom in een legenda blijven bij elkaar (`tableLegend`).
  Is dat woord met zijn icoon langer dan de regel, dan breekt het af met een koppelteken (`hyphens: auto`, #2863).
  Tussen het icoon en het woord staat een vaste spatie.
- **Waarom:** bij 320 pixels met tekst op 200% stak "doelpunten" 18 pixels buiten de kaart van de voorbeschouwing.
- **Alternatieven:** het icoon alleen op een regel laten staan; het woord zonder koppelteken afbreken; de kaart minder ruimte aan de zijkanten geven.
