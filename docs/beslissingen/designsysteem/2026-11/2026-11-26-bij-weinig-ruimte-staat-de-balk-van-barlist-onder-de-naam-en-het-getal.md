# Bij weinig ruimte staat de balk van `BarList` onder de naam en het getal

- **Datum:** 26 november 2026
- **Besluit:** heeft een `BarList` weinig ruimte, dan staan de naam en het getal op één regel en de balk eronder over de volle breedte (#1699).
  De balk blijft te zien.
  Het getal neemt hoogstens de helft van de eerste regel, zodat een lange eenheid naar een tweede regel gaat.
  De grens is 13rem eigen breedte van de lijst (een container query), dezelfde als die van `PredictionList` en `ScoreGrid`.
  Met gewone tekst is een lijst op 320 pixels breder dan die grens, met tekst op 200% op 320 en 360 pixels smaller.
- **Waarom:** zo houdt de naam de meeste ruimte, past het getal binnen de kaart en kun je de lengtes nog vergelijken.
- **Alternatieven:** de balk verbergen (mag, want hij is versiering, maar dan verlies je het overzicht); de naam boven, met balk en getal eronder (de balk is dan korter); alleen de vaste kolommen laten krimpen (de balk houdt dan bijna niets over).
