# Een bericht blijft hoogstens een jaar, en de dumps hebben de tabel zonder rijen

- **Datum:** 25 december 2026
- **Besluit:** De importer verwijdert een bericht een jaar na het versturen.
  De dumps en de kopie van acceptatie hebben de tabel `reader_messages` zonder rijen.
- **Waarom:** dezelfde termijn als voor de mail, en wat verwijderd is, is echt weg.
  Na het terugzetten van een back-up is de lijst leeg.
- **Alternatieven:** 30 dagen na het afhandelen verwijderen, of de rijen in de dumps laten.
