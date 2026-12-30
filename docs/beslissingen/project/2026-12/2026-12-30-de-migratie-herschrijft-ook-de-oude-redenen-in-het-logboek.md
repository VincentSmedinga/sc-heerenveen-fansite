# De migratie herschrijft ook de oude redenen in het logboek

- **Datum:** 30 december 2026
- **Besluit:** migratie `0154_rename_record_values` zet in `audit_log` en `match_edits` de vaste redenen en het begin van de toelichting om.
  Een reden die een redacteur zelf typte, verandert niet.
- **Waarom:** productie is nog nooit uitgerold, en alleen het woord verandert.
- **Alternatieven:** het logboek laten zoals het geschreven is.
