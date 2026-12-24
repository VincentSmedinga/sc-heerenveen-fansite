# Het relevantiefilter kijkt alleen naar de kop, en bewaart wat het niet toont

- **Datum:** 23 oktober 2026
- **Besluit:** het filter kijkt alleen naar de kop.
  Twijfelgevallen en afgewezen berichten bewaren we, maar tonen we niet, tot het beheer ze kan beoordelen.
- **Waarom:** de importer bewaart geen intro of categorie, en we lezen ze niet om te beslissen.
  Zo blijft duidelijk waar het filter op rust, en blijft het één zuivere functie die we met koppen kunnen testen.
  "Niets stil weggooien" betekent dat een mens een fout kan zien en herstellen (#76), en dat we regels kunnen verbeteren aan echte gevallen.
- **Alternatieven:** ook de intro en de categorie van de feed lezen en weer weggooien (nauwkeuriger, maar dan verwerken we meer van de bron dan we tonen); of een taalmodel laten beoordelen (traag, duur, niet te testen).
  Twijfelgevallen tonen met een label (het lijkt dan onze keuze); of afgewezen berichten niet bewaren (geen spoor).
- **Later:** sinds 23 december 2026 (#2429) bewaren we een irrelevant verhaal niet voor altijd; zie _Een irrelevant verhaal gaat 14 dagen nadat de feed het noemde weg_.
