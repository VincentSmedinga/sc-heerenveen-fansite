# De landcodes van de oude fansite gaan via een eigen lijst

- **Datum:** 10 november 2026
- **Besluit:** `players.json` bewaart `speler.nationaliteit` zoals de oude database hem schreef, en de stap `linie en land` vertaalt de code met de lijst `oldSiteCountryCodes` (`apps/importer/src/old-site-person-facts.ts`, #1052).
  Elke code van de oude tabel staat in de lijst, ook een code die gelijk blijft.
  Een code die er niet in staat, geeft geen land en een regel in het logboek; `YU` (Joegoslavië) staat er daarom niet in.
- **Waarom:** de oude site gebruikte eigen codes, en een deel daarvan is in ISO 3166 een ander land.
  `CR` was Kroatië (in ISO Costa Rica), `MA` Macedonië (in ISO Marokko) en `MC` Marokko (in ISO Monaco).
  Wie de twee letters als ISO-code leest, zet dus een fout land in de gegevens.
  De lijst is op 10 november 2026 nagekeken tegen de spelers die elke code hebben.
- **Alternatieven:** de code overnemen als hij in ISO bestaat (drie soorten fouten, zie hierboven); de code al bij de export vertalen (het bestand is dan geen kopie van de oude database meer).
