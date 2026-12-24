# Een cijfer van een supporter is een `decimal(3,1)` van 3 tot 9,5, en de gegeven cijfers blijven

- **Datum:** 5 december 2026
- **Besluit:** `grade` in `player_ratings` en `coach_ratings` is een `decimal(3,1)`, met een controle op 3 tot 9,5 in stappen van een half (#1956, migratie `0123_half_grades`).
  - De cijfers die al gegeven zijn, blijven: een 7 wordt 7.0.
    Een cijfer onder de 3 wordt 3 en een cijfer boven de 9,5 wordt 9,5, zodat de migratie op geen enkele database faalt.
  - Een venster dat open is tijdens de deploy blijft open, en de cijfers erin blijven geldig.
  - `gradeLimits` in het schema is het bereik van een nieuw cijfer (3 tot 9,5).
    `ratingLimits` blijft het bereik van een gemiddelde (1 tot 10), en de controles van `match_player_ratings`, `match_coach_ratings` en `old_season_ratings` blijven 1 tot 10, voor het archief van de Fansite.
  - Drizzle leest het cijfer als getal (`mode: 'number'`).
    Een kale query leest het als tekst, zoals "7.0".
- **Waarom:** de gemiddelden en de stap die een venster sluit (`closeRatingWindows`) blijven werken zoals ze zijn, en een query toont 7,5 als 7.5.
  Op acceptatie staan alleen 12 testcijfers van 6 tot 8, en Fans is niet open.
- **Alternatieven:** halve punten als `tinyint` (7,5 als 15), dan moet elke lezer en elk gemiddelde door twee delen; de cijfers op acceptatie wissen.
