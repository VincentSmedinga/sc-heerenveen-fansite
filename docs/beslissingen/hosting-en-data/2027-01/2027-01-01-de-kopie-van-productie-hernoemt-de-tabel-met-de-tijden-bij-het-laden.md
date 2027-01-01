# De kopie van productie hernoemt de tabel met de tijden bij het laden

- **Datum:** 1 januari 2027
- **Besluit:** `backup.mjs export` schrijft de tabel `acceptance_copy`, ook op productie.
  `pnpm db:pull-production` hernoemt haar na het laden tot `production_copy`.
- **Waarom:** de opdracht op de host blijft zoals ze is, dus ze werkt met elke versie die daar staat en met de kopie van acceptatie.
- **Alternatieven:** de export een naam meegeven (een nieuw argument, dat pas werkt na een deploy en dat een oude versie weigert).
