# De oude regels in het logboek krijgen de nieuwe actienaam

- **Datum:** 29 december 2026
- **Besluit:** de migratie van #2920 zet in bestaande regels van `audit_log` de acties `recap.hide` en `recap.show` om naar `report.hide` en `report.show`.
  Dit is de enige keer dat iets regels van het logboek wijzigt, en alleen de naam van de actie.
- **Waarom:** anders houdt de code twee namen voor dezelfde actie.
- **Alternatieven:** de opgeslagen waarden `recap.hide` en `recap.show` laten staan.
