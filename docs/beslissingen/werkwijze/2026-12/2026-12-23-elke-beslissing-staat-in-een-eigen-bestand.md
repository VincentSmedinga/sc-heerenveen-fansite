# Elke beslissing staat in een eigen bestand

- **Datum:** 23 december 2026
- **Besluit:** `docs/beslissingen/` houdt een map per onderdeel, met een bestand per beslissing.
  Dit vervangt _De beslissingen staan in een map met een bestand per onderdeel_.
- **Waarom:** bijna elke pull request schrijft aan het eind van dezelfde bestanden, en dat geeft steeds conflicten en een nieuwe run van CI.
- **Nadeel:** ongeveer 2.150 kleine bestanden.
  De geschiedenis van een oudere beslissing in git staat bij het oude bestand.
- **Alternatieven:** een merge-regel `union` in `.gitattributes` (GitHub past die niet toe, en hij kan regels ongemerkt door elkaar zetten); een bestand per maand per onderdeel (botst nog steeds); een bestand per issue (niet elke beslissing hoort bij een issue).
