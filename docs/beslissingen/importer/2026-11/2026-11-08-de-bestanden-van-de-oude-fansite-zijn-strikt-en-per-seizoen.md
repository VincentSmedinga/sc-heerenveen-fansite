# De bestanden van de oude fansite zijn strikt en per seizoen

- **Datum:** 8 november 2026
- **Besluit:** het script schrijft `clubs.json`, `players.json` en een bestand per seizoen, `matches-<seizoen>.json`, met een versienummer.
  De namen van de velden zijn Engels en leggen niets uit.
  `readOldSiteFile` en `readOldSiteData` in `apps/importer/src/old-site-file.ts` lezen ze met strikte schema's van zod, die een onbekend veld weigeren.
  Een test controleert de namen van alle velden in de bestanden tegen een lijst met toegestane namen (#875).
  Het bestand staat in `.prettierignore`: het script schrijft de opmaak, dus de commit-hook maakt geen andere bytes.
- **Waarom:** een bestand per seizoen houdt een wijziging in een review klein.
  Een veld dat niet in het schema staat, zoals een geboortedatum, kan er niet in komen zonder dat de lezer en de test falen.
  Een versienummer laat de import een bestand in een nieuwe vorm weigeren in plaats van fout lezen.
- **Alternatieven:** één bestand met alle wedstrijden (ongeveer 2 MB aan één diff).
  Een JSON-schema in een eigen bestand (nog een bestand om bij te houden naast de types).
