# Een geopende tabel past ook in een smalle kaart

- **Datum:** 30 november 2026
- **Besluit:** twee kaarten in een `CardGroup` staan pas naast elkaar als elk minstens 20,5rem breed is, zo breed als op een telefoon van 360 pixels.
  In een `DataTable.More` met alle kolommen en weinig ruimte, geopend of zonder JavaScript, mag een lange score, met een getal vanaf 1.000, na zijn streepje afbreken (#1777).
  Andere cellen breken niet.
- **Waarom:** Per competitie past met alle kolommen niet in een kaart van 208 tot 290 pixels, en ook niet op een telefoon van 320 pixels.
  De breedte van de kaarten is het besluit van #1782, dat hier eerder nodig was.
- **Alternatieven:** de kaart die opengaat over de hele rij laten lopen (de kaart springt dan onder de knop weg); de tabel in zijn eigen vlak laten schuiven (dat vraagt #1782 pas, en #1777 vraagt dat ze past); kleinere letters.
- **Later:** sinds 1 december 2026 schuift een geopende tabel die niet past in haar eigen vlak, zoals _Een tabel die niet past verbergt een kolom en wordt niet krapper_ al zei; zie _Een naam in een tabel breekt alleen tussen woorden, en de tabel schuift_ (#1813).
  De lange score die na zijn streepje afbreekt en de breedte van de kaarten blijven gelden.
