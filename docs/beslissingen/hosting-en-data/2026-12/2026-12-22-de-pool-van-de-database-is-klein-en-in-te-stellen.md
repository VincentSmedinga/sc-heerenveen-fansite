# De pool van de database is klein en in te stellen

- **Datum:** 22 december 2026
- **Besluit:** de host staat 20 verbindingen per gebruiker toe, en de site, de import van elk kwartier en een handmatige import delen ze (#2365).
  Daarom heeft de site standaard 2 verbindingen per appproces, een opdracht van de importer 3 en de migratie bij het starten 2.
  Elke instelling is een omgevingsvariabele, gelezen met `parseEnv`, met de standaardwaarden in `.env.example`: de grootte, de wachtrij, de tijd om te verbinden, de tijd om op een vrije verbinding te wachten en de tijd tot een stille verbinding sluit.
  `connect` krijgt ze als opties; zonder opties houdt het de standaardwaarden van de driver, voor tests en losse scripts.
  Een stille verbinding sluit na 30 seconden, en als alle verbindingen vrij zijn, sluit er binnen een seconde één.
- **Waarom:** de standaard van de driver (10 per proces, een wachtrij zonder grens, geen verbinding die sluit) is bij twee appprocessen al te veel voor 20, en dan wachten pagina's tot de voorkant van de host ze afbreekt.
  Met 2 en 3 past het bij 6 appprocessen: 12 + 3 + 3 + 2 = 20.
- **Alternatieven:** de standaard van 10 houden (breekt bij twee processen); een vaste kleine waarde in de code (dan is een andere limiet op productie een nieuwe release).
- **Keuze bij het bouwen:** de importer wacht zonder grens op een vrije verbinding en heeft geen grens op de wachtrij.
  Alleen een pagina hoeft snel te falen, en een importer die feeds naast elkaar leest, zou met een grens van 3 seconden zelf mislukken zodra de drie verbindingen bezet zijn.
- **Later:** sinds 22 december 2026 telt de site niet meer zelf (zie _De site telt zelf geen bezoeken meer_ in `redactie/`): de teller die een bezoek oversloeg zonder vrije verbinding is weg; de pool en haar grenzen blijven voor de pagina's, de importer en de migratie.
- **Later:** mijn.host bevestigde op 22 december 2026 dat de 20 per databasegebruiker geldt en op gedeelde hosting vaststaat.
  Productie krijgt dus geen hogere limiet, maar met een eigen databasegebruiker wel een eigen 20.
  Meer geeft alleen een VPS (zie _De verbindingen met de database_ in [`acceptatieomgeving.md`](../../../acceptatieomgeving.md)).
- **Later:** sinds 23 december 2026 is de wachtrij standaard 1000 en heeft een appproces één pool (zie _De wachtrij van de database is 1000 en een appproces heeft één pool_).
- **Later:** sinds 29 december 2026 is de grens voor een pagina standaard 10 seconden in plaats van 3 (zie _Een query wacht tot 10 seconden op een vrije verbinding_).
  De importer wacht nog steeds zonder grens.
