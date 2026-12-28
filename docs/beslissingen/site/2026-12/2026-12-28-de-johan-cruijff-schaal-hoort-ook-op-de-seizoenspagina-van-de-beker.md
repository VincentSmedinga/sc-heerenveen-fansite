# De Johan Cruijff Schaal hoort ook op de seizoenspagina van de beker

- **Datum:** 28 december 2026
- **Besluit:** de Johan Cruijff Schaal hoort bij Beker, ook op `/wedstrijden/beker/<seizoen>` (#2813).
  Hoe ver we kwamen en het aantal bekerwinsten tellen alleen de KNVB Beker.
- **Waarom:** we speelden om de Schaal omdat we de beker wonnen.
  De keuze Beker telt haar al, en de Schaal is geen ronde van de beker.
  Twee plekken die allebei "Beker" heten, geven zo dezelfde cijfers.
- **Alternatieven:**
  - de keuze Beker overal alleen de KNVB Beker laten tellen: dan telt de wedstrijd alleen nog bij Alles;
  - alleen de link op de seizoenspagina aanpassen: dat vraagt een extra keuze in het adres;
  - de wedstrijd op de bekerpagina van 2008/09 zetten: ze hoort bij het seizoen 2009/10.
- **Keuzes bij het bouwen:**
  - **De regel onder de tabel en het bijschrift** noemen de Schaal alleen in een seizoen waarin we om haar speelden.
  - **Het eerste kerngetal zonder bekende ronde** telt de wedstrijden in de KNVB Beker.
    De regel bij de doelpunten noemt dan het aantal wedstrijden, als dat anders is.
  - **Het anker van de nieuwe kaart** staat apart in `anchors.ts`: de verzonnen gegevens van de rooktest hebben alleen in 2004/05 een wedstrijd om de Schaal.
    Dat seizoen heeft geen wedstrijd in de KNVB Beker, dus zijn pagina heeft er geen kaart voor.
- **Later:** sinds 28 december 2026 heeft ook een seizoen met alleen de Schaal haar kaart; zie _Een seizoen met alleen de Johan Cruijff Schaal toont die wedstrijd_ (#2823).
  Het kerngetal telt dan de wedstrijden om de Schaal.
