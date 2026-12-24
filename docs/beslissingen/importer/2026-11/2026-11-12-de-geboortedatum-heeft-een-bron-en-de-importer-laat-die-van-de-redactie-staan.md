# De geboortedatum heeft een bron, en de importer laat die van de redactie staan

- **Datum:** 12 november 2026
- **Besluit:** een migratie geeft `persons` de kolom `birth_date_source`, met `wikidata` of `manual`, zoals `death_date_source` (#1164).
  - **Wat er al stond:** elke geboortedatum die er was, komt van Wikidata en krijgt de bron `wikidata`.
  - **De redactie** vult in het formulier van een persoon een heel jaar of een volledige datum in, met de bron `manual`.
    De importer vervangt die nooit: hij geeft `keep` door aan `storePersonData`, zoals bij een jaar van overlijden.
  - **Leegmaken** haalt de datum, de precisie en de bron weg, en zet `wikidata_read_at` leeg, zodat de importer de persoon bij de volgende run opnieuw leest en de datum van Wikidata weer invult.
  - **Samenvoegen:** een datum van de redactie gaat voor op een van Wikidata, ook als hij van de persoon komt die opgaat.
  - **De geboorteplaats** blijft bij de import en krijgt geen bron.
- **Waarom:** de redactie weet soms beter dan Wikidata wanneer een speler geboren is, vooral bij een speler zonder item.
  Zonder bron zou de volgende lezing die correctie wissen.
- **Alternatieven:** een eigen kolom voor de datum van de redactie naast die van Wikidata (twee datums om te kiezen op elke pagina); de importer een persoon met een geboortedatum niet meer laten lezen (dan komt een fout van Wikidata ook nooit meer recht).
