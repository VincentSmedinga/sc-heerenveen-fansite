# De import sluit het venster en zet de gemiddelden in `match_player_ratings`

- **Datum:** 22 november 2026
- **Besluit:** een stap van elke run van de import (`closeRatingWindows`) schrijft voor elke wedstrijd met cijfers van supporters, waarvan het venster dicht is en die nog geen gemiddelden met de bron `fans` heeft, het gemiddelde, het aantal en de spreiding per speler naar `match_player_ratings`.
  De stap doet niets als `FANS_UITBLINKER` of `FANS_ACCOUNTS` uit staat, en een tweede keer draaien verandert niets.
  Een fout in de stap is een waarschuwing in het logboek en geen mislukte import.
  Er is geen tweede tabel voor de gemiddelden: `match_player_ratings` heeft de bron `fans` al sinds #1465.
- **Waarom:** de pagina's lezen zo één kleine tabel, voor oude en nieuwe cijfers samen, zoals #1465 het bedoelde.
  De run draait elk kwartier, en het venster sluit op een aanvang.
- **Alternatieven:** een eigen cron-taak naast de import (nog een proces om te bewaken); de gemiddelden elke keer uit `player_ratings` uitrekenen.
- **Later:** zie _Fans staat op elke omgeving aan, zonder instelling per onderdeel_ (16 december 2026, #2149): de stap vraagt niet meer of een onderdeel aan staat.
