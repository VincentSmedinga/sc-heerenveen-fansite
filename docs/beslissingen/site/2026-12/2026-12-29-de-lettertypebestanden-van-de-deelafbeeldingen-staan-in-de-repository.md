# De lettertypebestanden van de deelafbeeldingen staan in de repository

- **Datum:** 29 december 2026
- **Besluit:** acht WOFF-bestanden uit `@fontsource/atkinson-hyperlegible-next` 5.3.1 staan met hun licentie in `apps/site/share-fonts/`.
- **Waarom:** `next/og` leest geen WOFF2 en geen variabel lettertype, dus het pakket van het designsysteem is niet bruikbaar.
  Als bestanden komen ze zonder omweg in de map naar de host.
- **Nadeel:** Dependabot werkt ze niet bij.
- **Alternatieven:** het pakket als dependency (de server moet dan in `node_modules` zoeken, die `assemble` plat maakt).
