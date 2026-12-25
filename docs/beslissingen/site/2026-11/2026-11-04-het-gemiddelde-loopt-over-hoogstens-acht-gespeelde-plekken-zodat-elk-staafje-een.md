# Het gemiddelde loopt over hoogstens acht gespeelde plekken, zodat elk staafje een punt heeft

- **Datum:** 4 november 2026
- **Besluit:** elk punt van de lijn van "Resultaten sinds" is het gemiddelde aantal punten per wedstrijd over die wedstrijd en de wedstrijden ervoor in dezelfde reeks, hoogstens acht, vier seizoenen (`timelineWindow` in `src/opponents.ts`, `runningAverage` in het designsysteem, #718).
  De eerste punten van een reeks middelen dus over minder dan acht wedstrijden, en elke gespeelde wedstrijd heeft een punt.
  Een gat (een seizoen zonder wedstrijd) stopt de lijn, en na het gat begint een nieuwe reeks.
  De kaart is er alleen als we minstens 4 wedstrijden in de Eredivisie tegen de club speelden (`hasTimeline`), zonder zin die zegt waarom.
- **Waarom:** de projecteigenaar bekeek vensters van 4, 6, 8 en 10 wedstrijden met de echte uitslagen tegen AZ en FC Groningen en koos 8, en daarna een grens van hoogstens 8 voor AZ en Excelsior Rotterdam, zodat de lijn bij elk staafje begint.
  Een gemiddelde over een volle reeks van acht liet de eerste jaren en elke reeks na een gat zonder lijn.
  Het gemiddelde over een gat heen trekken laat zien wat er niet is, dus een gat blijft een gat.
  `runningAverage` staat naast `movingAverage` (dat op een vol venster wacht, zoals de vormgrafiek van het seizoen).
- **Nadeel:** een punt aan het begin van een reeks middelt over weinig wedstrijden en springt meer; een reeks van één wedstrijd heeft alleen een stip.
- **Alternatieven:** een vol venster van 8 (een lijn die pas na vier seizoenen achter elkaar begint); een venster van 4, 6 of 10; het gemiddelde over een gat heen trekken.
- **Later:** zie _De lijn van het gemiddelde in Resultaten sinds komt pas vanaf acht wedstrijden_ (25 december 2026).
