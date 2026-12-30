# Met grote tekst in een smal blok blijft een woord in de eerste kolom heel

- **Datum:** 27 december 2026
- **Besluit:** is het blok van een tabel smaller dan 14 keer de lettergrootte, dan breekt een woord in de eerste kolom niet meer midden in het woord (#2754).
  De tabel schuift dan in haar eigen blok.
  De naam van een speler zonder vlag blijft ook heel als hij breder is dan het blok.
  Een naam met een vlag gaat eerst onder zijn vlag, zoals al was.
  Een ander woord dat breder is dan het blok, zoals een adres, breekt nog.
  Dat geldt ook voor een dichte `DataTable.More` die een kolom kan verbergen.
  De kleine tabellen van een `DataTable.Group` hebben geen blok dat schuift en blijven zoals ze waren.
- **Waarom:** op 320 pixels met tekst op 200% stonden er "Klaver / boer" en "Kerste / n".
  Met gewone letters is het blok ook op een smalle telefoon breder dan 14 keer de lettergrootte, dus daar verandert niets.
  Het is dezelfde grens als die van `stickyColumns`.
- **Nadeel:** met grote tekst staan de cijfers buiten beeld tot je opzij schuift.
- **Alternatieven:** `stickyColumns` op deze tabellen (dan staat de naam vast en past er naast niets); kleinere letters; namen overal heel houden (dan schuift een tabel ook met gewone letters).
- **Later:** zie _Elke tabel op de publieke site heeft dezelfde ruimte opzij_ (30 december 2026): alleen de tabellen van een groep met `rowLength` hebben nog geen blok dat schuift.
