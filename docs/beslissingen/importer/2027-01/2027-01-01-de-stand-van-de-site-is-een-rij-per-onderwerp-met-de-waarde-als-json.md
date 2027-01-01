# De stand van de site is een rij per onderwerp, met de waarde als JSON

- **Datum:** 1 januari 2027
- **Besluit:** de tabel `site_status` heeft per onderwerp één rij: het onderwerp, de tijd van de laatste geslaagde meting, de tijd van de laatste mislukking en de waarde als JSON.
  Elke bron van cijfers staat in een eigen bestand in `apps/importer/src/site-status/`, met één regel in de lijst `statusReaders`.
  Een meting die mislukt, laat de laatst bekende waarde staan.
- **Waarom:** de volgende onderdelen van het dashboard (#3065 en #3066) vragen zo geen migratie.
- **Alternatieven:** een tabel of kolommen per soort cijfer.
