# De doelpunten in de kop van een wedstrijd gaan onder de naam als ze niet passen

- **Datum:** 26 december 2026
- **Besluit:** op een plek smaller dan 19 rem staan in `MatchHeader` de naam en de doelpunten van een club op één regel.
  Past het langste woord van de naam dan niet naast het getal, dan gaat het getal naar de regel eronder, boven de doelpuntenmakers (#2695).
  Is het woord breder dan de hele regel, dan breekt het nog steeds.
- **Waarom:** op 320 pixels met tekst op 200 procent brak "Heerenveen" in "Heerenve" en "en": het woord is 181 pixels, de kolom van de naam 148 en het blok van de club 190.
- **Alternatieven:** de ruimte tussen naam en getal verkleinen (ook dan past het woord niet); het getal altijd onder de naam (dan verandert ook het beeld waar het wel past); een koppelteken (clubnamen krijgen er geen, en Chrome op Linux kent geen Nederlandse afbreking).
