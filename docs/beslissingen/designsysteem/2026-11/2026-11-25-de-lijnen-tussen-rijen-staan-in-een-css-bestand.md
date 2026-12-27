# De lijnen tussen rijen staan in één CSS-bestand

- **Datum:** 25 november 2026
- **Besluit:** de dunne lijn tussen de rijen van een lijst en de ruimte eromheen staan alleen in `components/row-lines/row-lines.css` (#1652).
  De componenten houden de opmaak van hun inhoud.
  Een nieuwe lijst met lijnen zet de klasse van haar rij in dat bestand, en `row-lines-css.test.ts` bewaakt dat geen ander bestand die lijn of ruimte zet.
  De extra pixel boven een `DiscussionItem` vervalt.
  De lijn tussen de groepen van `PickList` is 1 pixel in de lijnkleur van de kaart.
- **Waarom:** twaalf plekken tekenden de lijn zelf, met drie maten ruimte en met of zonder lijn boven de eerste rij.
- **Alternatieven:** een klasse die elk onderdeel in zijn markup zet (meer wijzigingen in de onderdelen voor hetzelfde resultaat); een variant van `List` (niet elke rij staat in een `List`).
- **Later:** zie _Records staan met een groot getal in een `RecordList`_ (23 december 2026): ook tussen records staan de lijnen alleen tussen twee rijen, niet boven de eerste.
- **Later:** zie _Een lijst in onderdelen toont de naam in kleine kapitalen onder een lijn_ (27 december 2026, #2760): `RecordList` bestaat niet meer; bij de houders van een record staat er geen lijn boven de eerste rij.
- **Later:** sinds 28 december 2026 staat in `row-lines.css` ook wanneer de eerste rij geen lijn heeft; zie _Een lijst onder haar eigen kop of term begint zonder lijn_ (#2799).
