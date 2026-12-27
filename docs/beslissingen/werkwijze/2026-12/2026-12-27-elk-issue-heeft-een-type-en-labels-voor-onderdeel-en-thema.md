# Elk issue heeft een type, en de labels zeggen het onderdeel en het thema

- **Datum:** 27 december 2026
- **Besluit:** elk issue heeft één type (Bug, Feature of Task) en minstens één `gebied: …`-label.
  - De andere labels zeggen het thema: `statistics`, `toegankelijkheid`, `beveiliging`, `juridisch`, `documentatie`, `idee` en `good first issue`.
  - De labels `bug`, `enhancement`, `duplicate`, `invalid`, `question`, `wontfix` en `help wanted` vervallen.
  - De regel voor elk type en label staat in `AGENTS.md`, onder _Planning_.
  - De formulieren voor issues zetten het type.
- **Waarom:** een nieuwe foutmelding had geen label `bug`, en de enige regel was één zin.
  Op 27 december 2026 had geen enkel van de ongeveer 1.380 issues een type.
  Het type zegt hetzelfde als `bug` en `enhancement`, dus twee keer invullen hoeft niet.
  Sluiten als "niet gepland" of "dubbel" zegt al wat `wontfix` en `duplicate` zeiden.
- **Nadeel:** een type valt in de lijst van issues minder op dan een rood label.
- **Alternatieven:** `bug` houden naast het type Bug; dan zet je alles twee keer en kan het verschillen.
  Geen types gebruiken en alleen labels; dan blijft het soort werk vrijwillig en staan er twee ordeningen door elkaar.
  Nieuwe labels voor tests of snelheid; het gebied en het type zijn genoeg.
