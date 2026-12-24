# De duim van een segmented control springt als de ruimte verandert

- **Datum:** 20 december 2026
- **Besluit:** bij een nieuwe keuze schuift de duim, en bij een nieuwe breedte van de plek springt hij (`data-jump`, #2231).
- **Waarom:** na het versmallen schoof de duim van zijn oude plek, stak buiten het scherm en liet de pagina opzij schuiven.
  Dat bleek bij drie opties op 320 pixels.
- **Alternatieven:** `overflow: clip` op de groep (knipt de focusrand van de opties af).
