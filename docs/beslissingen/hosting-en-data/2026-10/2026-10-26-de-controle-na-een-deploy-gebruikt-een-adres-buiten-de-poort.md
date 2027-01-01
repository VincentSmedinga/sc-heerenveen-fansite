# De controle na een deploy gebruikt een adres buiten de poort

- **Datum:** 26 oktober 2026
- **Besluit:** de controle na de deploy van acceptatie vraagt een adres op dat buiten de poort ligt.
  Dat adres zegt alleen of de site en de database in orde zijn.
- **Waarom:** de workflow heeft zo geen geheim nodig en toetst nog steeds dat de site draait.
- **Alternatieven:** een geheime header (een geheim erbij in GitHub en op de host); de controle laten vervallen.
