# Een persoon heeft een linie en een land, en een seizoen kan afwijken

- **Datum:** 10 november 2026
- **Besluit:** de linie van een persoon is de standaard, en de positie van een seizoen (`players.position`) is een afwijking (#1051).
  Een persoon heeft ook één land, als landcode van twee letters (`persons.country`), met een bron (`country_source`): `manual`, `wikidata`, `list`, `squad` of `old-site`.
  Een seizoen toont zijn eigen positie of land als dat er is, en anders dat van de persoon.
  De importer vult nu alleen de bron `wikidata`; `list`, `squad` en `old-site` zijn voor de bronnen van #1052.
- **Waarom:** een speler heeft één linie en één land in zijn loopbaan, en een seizoen is alleen een uitzondering.
  Zo vult één antwoord alle seizoenen.
  De gaten die overblijven zijn aantallen van personen, niet van rijen.
- **Alternatieven:** alles per seizoen laten (dezelfde gegevens tientallen keren invullen).
  Alleen het land van de eerste nationaliteit van Wikidata tonen, zonder eigen veld (de redactie kan het dan niet verbeteren).
- **Later:** sinds 10 november 2026 (#1052) vult de importer ook de bronnen `list`, `old-site` en `squad`; zie _De bronnen van de linie en het land hebben een vaste volgorde_.
- **Later:** sinds 16 november 2026 (#1287) toont een seizoen het land van de persoon, en alleen zijn eigen land als de rij geen persoon heeft of de persoon geen land; zie _Een speler heeft in elk seizoen het land van zijn persoon_.
