# De verversing leest productie met haar eigen export en schrijft alleen als acceptatie

- **Datum:** 1 januari 2027
- **Besluit:** één opdracht op de host, `packages/db/refresh-acceptance.mjs`, doet de verversing (#2543).
  - Vooraf leest de opdracht zelf de tabel met migraties van productie, met een `SELECT`.
  - Ze start `backup.mjs export` van de app die op productie draait, met alleen de gegevens van de gebruiker van productie, en stuurt de uitvoer direct naar de client van acceptatie.
  - Het pad van productie en haar bestand met instellingen staan vast in de code, en er is geen argument voor bron of doel.
  - Ze weigert als de gebruiker van acceptatie de database van productie kan zien.
  - Ze houdt het slot van de import en van de migraties, en draait de migraties die acceptatie verder is zelf, vóór ze de accounts terugzet.
  - De app van productie en het bestand `.release` leest ze alleen.
- **Waarom:** de versie van productie kent haar eigen tabellen, en de lijst in haar `export-plan.ts` zegt wat persoonlijk is.
  Zo kan niets dat schrijft bij productie, ook niet door een fout in de code.
- **Nadeel:** de opdracht gaat uit van `~/domains/sc.heerenveen.org/app` en `~/fansite-productie.env`.
  Verandert het pad van productie, dan verandert de code mee.
- **Alternatieven:** de export van de versie van acceptatie op de database van productie (die versie kan tabellen of kolommen verwachten die productie nog niet heeft); een dump eerst als bestand op de host (persoonsgegevens op de schijf); het pad van productie als geheim in de omgeving `acceptatie` (dan kiest een instelling de bron).
