# Op een smalle ring vallen de waarden weg, en een te breed totaal staat onder de ring

- **Datum:** 10 december 2026
- **Besluit:** `DonutChart` toont de waarden rond de ring pas vanaf de breedte van de ring waarop ze er passen (#1794).
  Die breedte hangt af van de langste waarde: 6,5 rem voor korte, 9,5 rem voor drie cijfers en 16 rem voor vier.
  Is het totaal breder dan het gat, ook na een afbreking na het streepje, dan staat het onder de ring.
  - Het totaal telt de letterafstand van WCAG 1.4.12 mee, zoals de getallen onder een as.
    De waarden rond de ring tellen haar niet mee: met die afstand steken ze iets verder uit, maar blijven ze vrij van de tekst rond de ring.
  - CSS kiest de plek van het totaal met `clamp()` op het verschil tussen de breedte van de tekst en die van het gat, zonder JavaScript.
- **Waarom:** met tekst op 200 procent op een telefoon staken de waarden buiten het venster en liep het totaal over de ring, zoals "128–103" bij Doelsaldo.
  De tabel naast de ring noemt alle waarden.
- **Alternatieven:** de waarden kleiner zetten (tegen de grotere tekst in); de ring groter maken (op een telefoon is er geen ruimte); het totaal kleiner zetten in plaats van eronder.
- **Later:** zie _De donutgrafiek verdwijnt uit het designsysteem_ (26 december 2026, #2617): `DonutChart` bestaat niet meer.
