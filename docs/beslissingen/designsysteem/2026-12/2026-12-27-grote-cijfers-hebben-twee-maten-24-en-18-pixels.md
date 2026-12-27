# Grote cijfers hebben twee maten, 24 en 18 pixels

- **Datum:** 27 december 2026
- **Besluit:** een groot cijfer heeft een van twee maten: groot (24 pixels, compact 20) of klein (18 pixels, compact 16) (#2768).
  - Groot is er voor elk cijfer dat het antwoord van een kaart is, ook de kerncijfers en de uitslag in de kop van een wedstrijd.
  - Klein is er voor een teken in een rij, een gemiddelde, de andere cijfers op de kaart Je punten en het scorebord van een voorspelling.
  - De tokens voor 52, 44 en 32 pixels zijn weg, en er is geen nieuw token.
  - Een kerncijfer dat niet op zijn kaart past, wordt net zo veel kleiner als nodig is, met één regel voor elke lengte.
- **Waarom:** de cijfers waren te groot, en vijf maten hadden geen regel.
  Met één regel voor elke lengte houdt een cijfer dat past de volle maat.
- **Nadeel:** de breedte van elk teken staat in `KeyFigures`, dus een andere letter vraagt een nieuwe meting.
  Een grotere letterafstand van de bezoeker (WCAG 1.4.12) telt niet mee in de schatting.
  Een gekrompen cijfer met streepjes breekt dan over twee regels, binnen zijn kaart.
  Marge inbouwen zou elk gekrompen cijfer voor iedereen kleiner maken.
- **Alternatieven:** 32, 24 en 18, met 32 voor de rij kerncijfers; de aparte regels voor korte en lange cijfers houden.
