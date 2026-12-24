# Op papier staan spelers met drie naast elkaar

- **Datum:** 14 december 2026
- **Besluit:** op papier staan de spelers van `PlayerList` met drie naast elkaar, van links naar rechts en dan op de volgende rij (#2128).
  Elke speler is een inline blok van een derde breed, zonder CSS-kolommen.
  Past een naam er niet in, met grote tekst in de browser, dan breekt ze af (`overflow-wrap: anywhere`).
  Op het scherm verandert niets.
- **Waarom:** het scheelt vellen en werkt in Chrome, Firefox en Safari.
  Safari drukt geen CSS-kolommen af.
  Een inline blok breekt niet, dus de naam en de regel eronder blijven bij elkaar.
- **Alternatieven:** twee kolommen houden; drie kolommen onder elkaar zoals op het scherm (in Safari blijft het dan één kolom, 37 vellen voor het overzicht per land); een grid op de lijst (Firefox verplaatst een grid dat niet past in zijn geheel).
