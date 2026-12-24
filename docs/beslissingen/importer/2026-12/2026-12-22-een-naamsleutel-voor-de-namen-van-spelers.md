# Eén naamsleutel voor de namen van spelers

- **Datum:** 22 december 2026
- **Besluit:** `nameKey` in `@fansite/shared/player-name` is de sleutel waarmee `linkOpponentPersons` en `linkStatsApiGoals` twee schrijfwijzen van een naam vergelijken: kleine letters, geen accenten, elk ander teken of rij tekens (streepje, punt, apostrof, spaties) één spatie, Þ als "th" en ð als "d".
  `linkOpponentPersons` en `linkStatsApiGoals` gebruiken hem; de twee eigen sleutels zijn weg.
  `looseNameKey` van de oude Fansite blijft zoals hij is (#2355).
- **Waarom:** twee sleutels liepen uiteen: de ene vouwde leestekens en Þ, de andere niet, en daardoor bleven spelers zonder persoon.
- **Alternatieven:** de sleutel van de oude Fansite voor alles gebruiken (de import van de oude Fansite verandert dan mee).
