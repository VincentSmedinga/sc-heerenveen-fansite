# De bestanden van de oude fansite staan naast `import.mjs` op de host, niet erin

- **Datum:** 8 november 2026
- **Besluit:** `pnpm --filter site assemble` kopieert `apps/importer/data/oude-fansite/` naar dezelfde plaats in de map voor de host.
  De opdracht zoekt de bestanden eerst naast `import.mjs` (`data/oude-fansite`) en anders in de repository (`defaultOldSiteFolder`).
  De bestanden zitten niet in de bundel.
- **Waarom:** cron start `import.mjs` elk kwartier en leest de bestanden nooit; twee megabyte in de bundel kost elke run tijd om te laden.
  De host kan de oude database niet bereiken, en een bestand in de deploy hoeft niemand los neer te zetten.
- **Alternatieven:** de bestanden in de bundel laden met een JSON-loader van esbuild (de bundel wordt dertig keer zo groot).
  De bestanden uit GitHub halen op het moment van de import (een verzoek naar een derde partij).
