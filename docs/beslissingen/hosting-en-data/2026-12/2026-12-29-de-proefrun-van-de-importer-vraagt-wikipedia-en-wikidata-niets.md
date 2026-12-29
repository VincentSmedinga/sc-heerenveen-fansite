# De proefrun van de importer vraagt Wikipedia en Wikidata niets

- **Datum:** 29 december 2026
- **Besluit:** de proefrun van een deploy draait `import.mjs --no-wikipedia` (#2863).
  Met die optie vraagt de import van elk kwartier Wikipedia en Wikidata niets; de rest doet hij zoals anders.
- **Waarom:** de database van de proefrun is leeg, dus de importer haalde bij elke deploy lijsten, wedstrijden en spelers op, tot Wikipedia vroeg om te wachten.
- **Alternatieven:** een omgevingsvariabele (die zou ook op de host per ongeluk aan kunnen staan); de database van de proefrun vullen zodat er niets te lezen is (meer om bij te houden); `SITE_ENV=local` de import van Wikipedia laten uitzetten (dan doet `pnpm import` op je eigen computer ook niets meer).
