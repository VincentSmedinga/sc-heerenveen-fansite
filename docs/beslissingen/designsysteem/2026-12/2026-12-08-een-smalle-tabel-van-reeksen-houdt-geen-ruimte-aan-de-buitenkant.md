# Een smalle tabel van reeksen houdt geen ruimte aan de buitenkant

- **Datum:** 8 december 2026
- **Besluit:** een `StreakTable` die smaller is dan 10em, zoals met tekst op 200% op een telefoon, houdt aan de buitenkant geen ruimte in de cellen (#2016).
  Het getal begint aan de rand, en de tekst loopt door tot de rand.
  De cel onder de kop houdt haar ruimte voor de focusrand van de knop met de wedstrijden.
  Alleen de regel tekst boven die knop loopt door tot de rand.
  Bij gewone tekst verandert er niets.
- **Waarom:** bij 200% op 320 pixels was de kolom van de kop 135 pixels breed, en braken "Loopt nog", "wedstrijden" en "2026/27" midden in het woord, zonder koppelteken.
  Met de 32 pixels erbij breekt een lang woord met een koppelteken en blijft een seizoen heel.
  Breken midden in een woord blijft de laatste uitweg.
  Zonder ruimte naast de knop viel de rechterkant van de focusrand weg, omdat de tabel in een schuivend vlak staat.
- **Alternatieven:** de grijze regel en de knop onder het getal door laten lopen (de tabel ziet er dan bij elke breedte anders uit); de tabel laten schuiven (in strijd met _Een eigen tabel voor reeksen, en een `Disclosure` zonder rand_).
- **Later:** zie _In een heel smalle tabel van reeksen staat het getal boven de reeks_ (28 december 2026, #2794): het getal begint niet meer naast de tekst.
