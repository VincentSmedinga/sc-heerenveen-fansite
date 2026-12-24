# Een artikel is gepubliceerd als `published_at` gevuld is en niet na nu ligt

- **Datum:** 25 oktober 2026
- **Besluit:** een artikel staat op de site als `published_at` een tijd heeft die niet na het moment van nu ligt.
  Een artikel met een lege `published_at` is een concept, en met een tijd in de toekomst staat het er pas als die tijd komt.
  Intrekken is `published_at` weer leeg maken.
- **Waarom:** één kolom zegt alles, ook voor de SQL-opdrachten van de eigenaar zolang het beheer ontbreekt (#264), en een gepland artikel kost niets extra.
- **Alternatieven:** een aparte kolom `status` (twee kolommen die elkaar kunnen tegenspreken, en een concept met een tijd zou raadselachtig zijn); een tijd in de toekomst weigeren (kan niet in een kolom, en de eigenaar kan een artikel dan niet vooruit zetten).
- **Hoe:** de queries krijgen het moment van nu mee, zoals `listRecentItems`, en vergelijken met `lte`.
  Een concept en een adres dat geen artikel is geven dezelfde pagina "niet gevonden" met een 404, zodat niets verraadt dat een concept bestaat.
  Het adres moet precies kloppen: de collatie van de tabel negeert hoofdletters en een spatie erachter, en dat zou één artikel twee adressen geven, dus de query vergelijkt de `slug` daarna nog eens exact.
