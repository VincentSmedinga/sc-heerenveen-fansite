# De import bewaart elke wedstrijd zoals ze was voor het jubileumboek

- **Datum:** 30 december 2026
- **Besluit:** vlak voordat de stap `jubileumboek` een wedstrijd voor het eerst wijzigt, bewaart hij haar als JSON in de tabel `match_book_originals`.
  - Een latere import schrijft die rij niet over.
  - Met `--book-list` schrijft de stap uit die rijen een lijst van wat het boek vervangt, ook bij `--dry-run`.
  - De rij verdwijnt met haar wedstrijd, en geen pagina en geen openbaar logboek leest haar.
- **Waarom:** alleen zo komen de invoer van de redactie en de gegevens van Wikipedia precies terug.
  Dezelfde rij geeft ook de lijst.
- **Alternatieven:** het archief en Wikipedia opnieuw lezen (de invoer van de redactie is dan weg, en Wikipedia verandert);
  een back-up terugzetten (alles van daarna is dan weg).
