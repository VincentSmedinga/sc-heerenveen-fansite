# De vier van een fan staan in `fantasy_picks`, en de erfenis wordt in de query uitgerekend

- **Datum:** 22 november 2026
- **Besluit:** de vier staan per fan en wedstrijd in één rij van `fantasy_picks`, met de vier spelers in `player_1_id` tot `player_4_id` in de volgorde van het formulier.
  Een fan zonder rij voor een wedstrijd heeft de vier van de laatste eerdere wedstrijd van hetzelfde seizoen waar hij een rij voor heeft.
  Dat rekent `fourOf` uit, uit de rijen die er al zijn, zonder taak en zonder extra rijen.
  Een fan die nog nooit koos, heeft geen vier en scoort niets.
  Een speler is een rij van één seizoen, dus in een nieuw seizoen begint iedereen zonder vier.
  Een speler telt voor de grens van tien als hij bij de aftrap in de vier staat, ook als de vier is geërfd (`usesBefore`).
  Een geërfde speler die daardoor al zijn tien heeft, telt in die wedstrijd niet mee: de pagina zet hem uit het formulier, streept zijn tegel door en zegt het in tekst.
  De server weigert een speler met zijn tien, een speler die er niet is, een speler die twee keer wordt gestuurd, meer dan twee uit één linie, en alles behalve vier.
- **Waarom:** een erfenis in de query voorkomt een nul voor wie een keer niet kijkt, en kost geen taak.
  De tien tellen ook de geërfde wedstrijden, anders zou een fan een speler eindeloos kunnen laten staan.
- **Alternatieven:** een rij per fan voor elke wedstrijd, door een taak gemaakt; de erfenis over het seizoen heen laten lopen (de spelers hebben per seizoen een eigen rij, dus daar is geen koppeling voor).
- **Let op:** `fantasy_picks.supporter_id` wordt leeg bij het opheffen van het account (`ON DELETE SET NULL`), zoals bij `predictions`; de pagina "Alles wat we van je bewaren" toont de gekozen vier (`fjouwerData`).
  Dit issue bewaart geen punten: die van #1471 komen uit de verslagen en worden nooit opgeslagen.
