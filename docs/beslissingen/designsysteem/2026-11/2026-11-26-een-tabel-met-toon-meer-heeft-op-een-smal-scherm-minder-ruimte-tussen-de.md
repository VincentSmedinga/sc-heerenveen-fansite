# Een tabel met "Toon meer" heeft op een smal scherm minder ruimte tussen de kolommen

- **Datum:** 26 november 2026
- **Besluit:** in `DataTable.More` houden de cijferkolommen onder 24rem de helft van hun ruimte aan de zijkanten, en de eerste kolom de helft van de ruimte erachter (#1674).
  Dat is dezelfde ruimte als in een tabel die sorteert.
  Op een telefoon van 320 pixels kan het seizoen in de kaart Per seizoen daardoor over twee regels lopen, en bij lange getallen na "Toon meer" over drie.
- **Waarom:** met de minuten erbij paste de tabel niet op 320 pixels.
  De projecteigenaar wil de minuten op een telefoon meteen zien.
- **Alternatieven:** de minuten achter "Toon meer" (het seizoen blijft dan op één regel); de tabel zijwaarts laten scrollen.
- **Later:** sinds 30 november 2026 hebben de cijferkolommen op elke breedte dezelfde ruimte (#1782); zie _Tussen twee cijferkolommen staat op elke breedte 16 pixels_.
- **Later:** sinds 1 december 2026 gaan in Per seizoen op een smalle kaart de minuten achter "Toon meer" (#1851); zie _Een kolom kan pas op een smaller blok achter "Toon meer" gaan_.
