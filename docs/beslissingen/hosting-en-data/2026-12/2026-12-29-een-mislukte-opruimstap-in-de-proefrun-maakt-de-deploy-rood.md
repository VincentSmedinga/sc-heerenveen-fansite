# Een mislukte opruimstap in de proefrun maakt de deploy rood

- **Datum:** 29 december 2026
- **Besluit:** lukt in de proefrun het opruimen van accounts of berichten, de herinneringen, het sluiten van Uitblinker of de mail met twijfelgevallen niet, dan is de deploy rood (#2861).
  `scripts/check-trial-import.js` zoekt daarvoor de regels die met de naam van de stap en `: warning` beginnen.
  Op de host blijft het een waarschuwing en gaat de import door.
- **Waarom:** de database van de proefrun is leeg en nieuw, dus een mislukking is een fout in de code of de instellingen.
  Een waarschuwing bij een groene deploy leest niemand.
- **Alternatieven:** alleen de waarschuwing laten verdwijnen (de volgende fout blijft dan weer onopgemerkt); elke `warning` rood maken (een storing bij Wikipedia houdt dan een deploy tegen); de importer met een vlag laten stoppen bij een fout (een tweede gedrag in de importer, alleen voor de deploy).
- **Later:** ook het opruimen van irrelevante berichten maakt de deploy rood, met de regel `Irrelevant items: warning` (#2863).
