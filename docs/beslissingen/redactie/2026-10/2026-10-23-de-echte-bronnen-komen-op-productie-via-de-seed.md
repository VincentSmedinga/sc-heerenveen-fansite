# De echte bronnen komen op productie via de seed

- **Datum:** 23 oktober 2026
- **Besluit:** de echte bronnen komen op productie via een eigen lijst in de seed, `realSources`, die de site bij het opstarten toepast, tot het beheer (#31) bronnen kan toevoegen.
  De site werkt een bron die er al staat bij op haar domein, maar niet wat het beheer straks wijzigt: `enabled`, de velden `consent_*`, `attribution` en het beleid voor intro, foto en insluiten.
  `pnpm db:seed` blijft op productie weigeren.
  Zodra het beheer bronnen kan toevoegen, verdwijnt de lijst `realSources` uit de seed.
- **Waarom:** het is de kleinste wijziging die een gevulde site geeft, en het hergebruikt de weg die acceptatie al heeft.
  De velden die het beheer straks wijzigt, blijven staan.
- **Alternatieven:** een migratie die de bronnen invoegt (gegevens tussen het schema); een opdracht op de host via SSH (nog een stap die de eigenaar moet onthouden); wachten op het beheer (de site gaat leeg live).
