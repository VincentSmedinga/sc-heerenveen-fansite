# Het eerste woord in een legenda breekt af met een koppelteken als het niet past

- **Datum:** 29 december 2026
- **Besluit:** het icoon en de eerste vier letters van een kolom in een legenda blijven bij elkaar (`tableLegend`).
  Is het woord met zijn icoon langer dan de regel, dan breekt het daarna af met een koppelteken (`hyphens: auto`, #2863).
  Dat geldt voor elk woord van een item dat afbreekt, ook in de toelichting.
- **Waarom:** bij 320 pixels met tekst op 200% stak "doelpunten" 18 pixels buiten de kaart van de voorbeschouwing.
- **Alternatieven:** alleen een vaste spatie, maar Chromium breekt ook daar na het icoon; het icoon alleen op een regel laten staan; het woord zonder koppelteken afbreken; de kaart minder ruimte aan de zijkanten geven.
- **Later:** de eerste vier letters staan niet meer bij het icoon; het koppelteken blijft.
  Zie _In een legenda blijven alleen het icoon en de spatie bij elkaar_ (#2868).
