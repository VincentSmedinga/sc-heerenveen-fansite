# `YearCards` zet een archief in kaarten per jaar, en de gemiddelde score is een kolom met een pictogram

- **Datum:** 21 december 2026
- **Besluit:** `YearCards` is een kaart per jaar, naast elkaar (drie kolommen waar plaats is, anders twee, op een telefoon onder elkaar), met het jaar als kop en een kleine tabel met een regel per maand en één cijfer (#2273).
  Het is gebouwd uit `CardColumns`, `Card` en `DataTable`.
  De kolom van het cijfer komt uit `tableColumns` met het nieuwe pictogram `average` (een cirkel met een streep erdoor, Ø) en het woord "gemiddelde score".
  De kop toont alleen het pictogram, en de pagina zet één zin erboven die zegt wat het is.
- **Waarom:** een lijst per jaar met een regel "Gemiddeld 4,1 van 10" onder elke maand herhaalde dezelfde woorden bij elke maand.
  Met een pictogram in de kop blijft elke regel een maand en een getal.
- **Alternatieven:** de kaarten in de site bouwen (dan komt het ontwerp niet in Storybook); het woord "Gem" in de kop (een afkorting zonder pictogram, terwijl de kolommen van `tableColumns` er een hebben); drie kolommen zonder terugval op twee (te smal op een middelbare breedte).
