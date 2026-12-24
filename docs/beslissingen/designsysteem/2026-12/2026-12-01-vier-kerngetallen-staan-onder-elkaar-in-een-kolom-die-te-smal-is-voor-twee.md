# Vier kerngetallen staan onder elkaar in een kolom die te smal is voor twee

- **Datum:** 1 december 2026
- **Besluit:** in een kolom smaller dan 14 rem staan vier kerngetallen in `KeyFigures` een per rij, in plaats van twee aan twee (#1832).
  - De grens is de breedte van de lijst zelf, in rem, dus ze volgt de tekstgrootte van de browser.
  - Op een telefoon van 320 pixels is de lijst 18 rem breed, dus bij gewone tekst verandert er niets.
    Met de tekst op 200% is ze 8 tot 12 rem breed, en dan staan de kaarten onder elkaar.
- **Waarom:** twee kaarten naast elkaar hebben bij grote tekst geen ruimte voor hun getal: de binnenruimte neemt dan het grootste deel van de kaart.
  Een kort getal werd daar 12 tot 18 pixels, kleiner dan bij gewone tekst.
  Onder elkaar is het 75 tot 104 pixels, groter dan bij gewone tekst.
  Het volgt de lat van #1786: eerst afbreken, dan onder elkaar zetten, en niets verbergen.
- **Alternatieven:** de getallen kleiner laten worden zonder ondergrens (ze lezen dan niet meer); een ondergrens voor de letters (het getal valt dan buiten zijn kaart); ook twee of drie kerngetallen onder elkaar zetten (die lopen bij grote tekst al door naar een eigen regel).
