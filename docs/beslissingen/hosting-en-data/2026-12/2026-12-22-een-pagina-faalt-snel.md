# Een pagina faalt snel

- **Datum:** 22 december 2026
- **Besluit:** de wachtrij heeft een grens (standaard 50 wachtende queries), en een query die langer dan 3 seconden op een vrije verbinding wacht of niet binnen 3 seconden kan verbinden, faalt.
  De driver kent geen time-out voor het wachten op een vrije verbinding, dus `connect` zet daar zelf een bovenop.
  Een pagina die om deze reden faalt, toont de bestaande foutpagina met de status die Next.js geeft (200).
  Het antwoord is `Cache-Control: no-store`, en de e2e-test van de foutpagina toetst dat.
- **Waarom:** een bovengrens op de wachtrij en op het wachten maakt van een pagina die een minuut kruipt en wordt afgebroken, een foutpagina binnen een paar seconden.
- **Alternatieven:** de wachtrij laten zoals hij is (de pagina wacht, de voorkant breekt af).
- **Keuze bij het bouwen:** een aanvraag die opgaf, blijft in de wachtrij van de driver tot er een verbinding vrijkomt; die geeft hij dan meteen terug.
  De rij is daardoor kort bezet, en de grens van de wachtrij houdt hem klein.
  De wachtrij is op 50 gezet en niet op 8: een pagina stelt zelf al tot een stuk of tien queries tegelijk, dus bij 8 viel een pagina om bij twee gelijktijdige bezoekers (gezien in de e2e-tests van CI).
  De tijd om te wachten (3 seconden) is de eigenlijke bescherming.
- **Later:** sinds 23 december 2026 is de wachtrij standaard 1000 (zie _De wachtrij van de database is 1000 en een appproces heeft één pool_): de grens van 50 was bij een handvol pagina's tegelijk al vol.
- **Later:** sinds 29 december 2026 wacht een query standaard 10 seconden op een vrije verbinding (zie _Een query wacht tot 10 seconden op een vrije verbinding_).
  De tijd om te verbinden blijft 3 seconden.
