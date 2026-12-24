# Verbergen, tonen en op de site zetten gelden voor het hele verhaal

- **Datum:** 16 december 2026
- **Besluit:** "Verberg", "Toon weer", "Op de site zetten" en "Herstellen" in `/beheer/berichten` gelden voor elk bericht van het verhaal (#2145).
  Een losse versie is alleen te lezen.
  Welke berichten dat zijn, bepaalt de server uit de database.
  Elk bericht dat verandert, krijgt een regel in het logboek, en een bericht dat al verborgen was, houdt zijn eigen reden.
- **Waarom:** na het verbergen van één kopie komt meestal een andere ervoor in de plaats, dus zo'n knop doet weinig.
- **Nadeel:** een redacteur kan niet alleen een kop met een fout weghalen.
  Een versie die na het verbergen binnenkomt, kan het verhaal weer op de site zetten; dat lost #2147 op.
- **Alternatieven:** knoppen per versie in "Alle versies".
- **Later:** een versie die na het verbergen binnenkomt, is nu meteen verborgen; zie _Een verborgen verhaal blijft verborgen, ook voor versies die later komen_ in `importer/` (16 december 2026).
