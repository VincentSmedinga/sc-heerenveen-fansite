# Een run vraagt GoatCounter alleen naar gisteren en naar dagen die ontbreken

- **Datum:** 1 januari 2027
- **Besluit:** de importer haalt de bezoekcijfers op en schrijft ze in `site_status`, onder `visits` (#3066).
  - Een run vraagt gisteren op: het aantal bezoekers en de vijf meest bekeken pagina's.
  - Een oudere dag van de dertien vraagt hij alleen zolang die nog niet in de tabel staat, met een halve seconde tussen twee vragen.
  - Lukt een oudere dag niet, dan bewaart hij wat hij heeft en vraagt de rest de volgende run.
- **Waarom:** GoatCounter begrenst het aantal vragen, en een dag die voorbij is, verandert niet.
- **Alternatieven:** elke run alle dertien dagen opvragen, wat elk kwartier veertien vragen kost.
