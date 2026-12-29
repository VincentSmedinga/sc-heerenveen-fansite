# Een query wacht tot 10 seconden op een vrije verbinding

- **Datum:** 29 december 2026
- **Besluit:** `DATABASE_ACQUIRE_TIMEOUT_MS` is standaard 10000 (was 3000) (#2849).
  Een zelf gezette waarde blijft gelden, ook 0.
- **Waarom:** kort na een deploy is het geheugen van de app leeg en kost een pagina veel queries, op 2 verbindingen per appproces.
  Op acceptatie gaf dat drie keer de foutpagina.
  In een nabootsing met 30 pagina's tegelijk gaf wachten tot 3 seconden 8 foutpagina's bij Speeltijd, en tot 10 seconden geen.
  De vertraging van 30 milliseconden per antwoord van de database was daarbij een aanname.
  Het is een kleine wijziging zonder stap op de host.
- **Nadeel:** blijft de database hangen, dan duurt het langer voor de foutpagina komt.
  Onder een piek duurde de traagste pagina in de nabootsing 16 seconden (Speeltijd) en 29 seconden (spelers).
- **Alternatieven:** een pool van 4 (liet bij de spelerspagina's nog gaten, en de som met de 20 van de host hangt af van het aantal processen); minder queries per pagina (meer werk); het geheugen vullen na een deploy (ongeveer 2.500 pagina's, die 5 minuten tot een uur bewaard blijven); een tweede poging (extra druk op een drukke database).
