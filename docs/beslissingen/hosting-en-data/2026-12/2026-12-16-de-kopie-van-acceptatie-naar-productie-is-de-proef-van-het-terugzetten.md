# De kopie van acceptatie naar productie is de proef van het terugzetten op de host

- **Datum:** 16 december 2026
- **Besluit:** de eenmalige kopie van acceptatie naar productie geldt als de proef van het terugzetten op de host.
- **Waarom:** het is dezelfde dump en hetzelfde terugzetten, met dezelfde programma's op dezelfde host, in een lege database.
  De deploy controleert daarna `/` en `/bronnen`.
  Mislukt het, dan gaat er niets verloren.
- **Alternatieven:** een aparte proef op acceptatie met een tweede database.
