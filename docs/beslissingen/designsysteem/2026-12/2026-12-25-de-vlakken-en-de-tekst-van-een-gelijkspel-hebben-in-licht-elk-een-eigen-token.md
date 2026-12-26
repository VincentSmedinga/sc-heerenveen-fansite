# De vlakken en de tekst van een gelijkspel hebben in licht elk een eigen token

- **Datum:** 25 december 2026
- **Besluit:** een staaf, een deel van een balk en een plak van een gelijkspel krijgen `--hf-colour-outcome-draw-fill`: grijs-550 in licht en grijs-300 in donker (#2613).
  Tekst, zoals "gelijk" en een uitslag als 1–1, houdt `--hf-colour-outcome-draw`, in licht grijs-600.
  - Een tekst in de toon van een grafiek, zoals de letter in `MarkRow`, neemt `--hf-chart-text-colour`.
  - Het pictogram van een gelijkspel (`MatchIcon`) en het teken bij een opvallende uitslag houden de kleur van de tekst: ze dragen een teken erin en zijn geen staaf of plak.
  - Een wit cijfer op grijs-550 haalt 4,8:1.
- **Waarom:** een grijze balk mag lichter zijn dan grijze tekst.
- **Alternatieven:** één token voor beide (dan is de balk zo donker als tekst, of de tekst haalt op het sterke vlak geen 4,5:1).
