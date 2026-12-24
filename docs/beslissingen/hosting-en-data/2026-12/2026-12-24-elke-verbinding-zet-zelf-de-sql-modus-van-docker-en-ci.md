# Elke verbinding zet zelf de SQL-modus van Docker en CI

- **Datum:** 24 december 2026
- **Besluit:** `connect` in `@fansite/db/client` zet op elke nieuwe verbinding de SQL-modus `STRICT_TRANS_TABLES,ERROR_FOR_DIVISION_BY_ZERO,NO_AUTO_CREATE_USER,NO_ENGINE_SUBSTITUTION`.
- **Waarom:** de server van de host staat niet in strict mode, en op onze computers en in CI wel.
  Past een waarde niet in een kolom, dan kapte de host haar af met alleen een waarschuwing.
  We zetten de hele lijst, zodat het resultaat hetzelfde blijft als de host zijn instelling verandert.
- **Alternatieven:** alleen de ontbrekende modus toevoegen aan die van de server, dan volgt de uitkomst de host.
  De instelling van de server wijzigen, wat op de gedeelde hosting niet kan.
