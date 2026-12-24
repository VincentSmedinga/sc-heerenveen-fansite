# We nemen de Nederlandse dagbladen van Mediahuis

- **Datum:** 18 november 2026
- **Besluit:** het Dagblad van het Noorden, het Friesch Dagblad, De Limburger, het Noordhollands Dagblad, De Gooi- en Eemlander, het Haarlems Dagblad, het Leidsch Dagblad en de IJmuider Courant staan in het register, en De Telegraaf krijgt twee sportfeeds erbij.
  Elke algemene sport- of voetbalfeed heeft het filter `club`, ook die over FC Groningen en AZ.
  Een gedeeld artikel binnen Mediahuis krijgt geen regel: geen `publisher` en geen `local`.
- **Waarom:** de feeds zijn open (een 200), en `robots.txt` weert ons niet: het voorbehoud tegen datamining is commentaar, en alleen genoemde AI-crawlers zijn geweigerd, net als bij de Leeuwarder Courant.
  Het filter laat alleen berichten over de club door.
  Een krant zonder bericht kost een verzoek per run.
  De feeds over andere clubs geven nieuws over de tegenstander rond een wedstrijd.
  In een run op 18 november 2026 stond geen artikelcode bij twee kranten (720 berichten), en de regel van #1367 hangt aan het teken `~` van DPG Media, dus een regel voor Mediahuis zou werk zonder winst zijn.
  Een 404 met een lege RSS-tekst is een fout van de feed: de fetcher oordeelt op de status.
- **Alternatieven:** alleen de kranten met berichten over de club; de feeds over FC Groningen en AZ weglaten; nu een `publisher` en een sleutelregel voor Mediahuis maken.
- **Later:** vervangt _We wijzen het Dagblad van het Noorden af_ (9 november 2026).
- **Later:** zie _Mediahuis krijgt één uitgever, met een sleutel uit de kop en de dag_ (27 november 2026): een gedeeld artikel krijgt nu wel een regel, met `publisher` `mediahuis` en een sleutel uit de kop en de dag.
