# Een `DataTable.Group` met `rowLength` zet hoogstens drie tabellen naast elkaar, op vaste plaatsen

- **Datum:** 26 december 2026
- **Besluit:** in een groep met `rowLength` is elke kolom minstens een derde van de groep, en een leeg element houdt de plek van een tabel die er niet is (#2614).
  - Een kolom is nooit smaller dan een rij op één regel vraagt: de tekens van `rowLength` en 1,25rem voor de ruimte om de cellen.
    Ze is ook nooit smaller dan 5,75rem, zodat de koppen "Verlies" en "keer" passen.
    Het blokje van een ring telt niet meer mee.
  - Een kop, een uitslag en een aantal breken niet af, ook zonder blokje.
  - De buitenste cellen hebben aan de buitenkant geen ruimte: die is de ruimte tussen de tabellen.
  - Met grote tekst of weinig ruimte staan er twee of één naast elkaar, zoals eerst.
- **Waarom:** bij Uitslagen geteld horen Winst, Gelijk en Verlies op hun eigen plek te staan, ook als een seizoen geen gelijkspel heeft, en alle drie naast elkaar op een telefoon van 390 pixels.
- **Alternatieven:** een nieuwe eigenschap naast `rowLength` (twee vormen om bij te houden, terwijl alleen deze kaart `rowLength` gebruikt); een eigen raster in de site (de site heeft geen eigen opmaak).
