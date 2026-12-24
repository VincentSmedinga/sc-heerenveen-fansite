# Leeftijd van de selectie toont een leeftijd pas vanaf drie bekende geboortedata

- **Datum:** 5 december 2026
- **Besluit:** een seizoen met minder dan drie bekende geboortedata heeft in Leeftijd van de selectie een streepje in plaats van een leeftijd, en geen punt in de grafiek (#1861).
- **Waarom:** bij één bekende datum verraadt een leeftijd op één decimaal ongeveer de geboortemaand, en samen met het geboortejaar op de pagina van de speler bijna de datum.
- **Alternatieven:** een minimum van vijf; afronden op hele jaren.
- **Keuzes bij het bouwen** (5 december 2026):
  - **Onbekend en het streepje:** een seizoen zonder bekende geboortedatum houdt "Onbekend" in de tabel.
    Het streepje staat bij één of twee bekende data: die leeftijd kennen we wel, maar we tonen haar niet.
  - **Geen enkel seizoen met een leeftijd:** de kaart houdt haar kop en één zin.
    Kennen we geen geboortedatum, dan blijft dat "We kennen de geboortedatum van de spelers van de selectie nog niet."
    Kennen we er wel een paar, dan staat er "We kennen de geboortedatum van te weinig spelers per selectie om een leeftijd te tonen.", want de eerste zin zou dan niet kloppen.
