# De CSP laat afbeeldingen van het type `data:` toe

- **Datum:** 28 oktober 2026
- **Besluit:** `img-src` wordt `'self' data:`.
  Een `data:`-afbeelding is een afbeelding in de pagina zelf en vraagt niets van een ander domein.
  Dit vult _Een Content Security Policy die derden blokkeert, zonder nonces_ aan.
- **Waarom:** de bibliotheek tekent de kaart als een SVG-afbeelding in een `data:`-adres (zie _De afbeelding van een kaart wordt in de browser gemaakt_).
  Zonder dit staat de CSP dat niet toe.
  Het principe blijft: een pagina laadt niets van een ander domein.
  `blob:` is niet nodig: de bibliotheek werkt zonder web worker (`workerNumber: 0`), want een worker zou van een `blob:`-adres starten.
- **Alternatieven:** `blob:` toelaten (alleen als de bibliotheek het echt nodig heeft, en dat is niet zo); `img-src *` (zou verzoeken naar elk domein toelaten, en dat doen we niet).
