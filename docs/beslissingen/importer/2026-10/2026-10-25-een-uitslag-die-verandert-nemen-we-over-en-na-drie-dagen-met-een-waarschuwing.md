# Een uitslag die verandert, nemen we over, en na drie dagen met een waarschuwing

- **Datum:** 25 oktober 2026
- **Besluit:** verandert Wikipedia een uitslag, dan neemt de import de nieuwe uitslag over.
  Stond de oude uitslag drie dagen of langer vast, dan schrijft de import ook een waarschuwing met de oude en de nieuwe uitslag, in de uitvoer en in `match_imports.last_warning`.
  `matches.result_set_at` houdt bij sinds wanneer de uitslag zo staat; het verandert alleen als de uitslag verandert.
- **Waarom:** soms klopt de verbetering, en een tikfout herstellen is een gewone bewerking.
  Een uitslag die na dagen nog verandert, is zeldzaam genoeg om een mens te laten kijken, en dan kan het beheer (#272) de uitslag zetten.
- **Alternatieven:** een gewijzigde uitslag niet overnemen tot een mens hem goedkeurt (een goede verbetering blijft dan liggen).
  Elke wijziging van een uitslag melden (te veel meldingen voor een tikfout van een uur oud).
- **Later:** zie _Een wijziging van Wikipedia krijgt een betrouwbaarheid, en een verdachte wijziging wacht_.
  De import neemt niet meer elke gewijzigde uitslag over: een uitslag die 24 uur of langer vaststond, of een wedstrijd van drie dagen of langer geleden, wacht zeven dagen of tot een mens besluit.
  Een correctie van minder dan 24 uur oud gaat nog door, met een waarschuwing.
