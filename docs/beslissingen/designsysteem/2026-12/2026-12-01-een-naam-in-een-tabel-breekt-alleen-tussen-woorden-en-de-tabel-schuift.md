# Een naam in een tabel breekt alleen tussen woorden, en de tabel schuift

- **Datum:** 1 december 2026
- **Besluit:** de rijkop van een tabel krimpt niet verder dan zijn langste woord (#1813).
  Past de tabel dan niet, dan schuift ze in haar eigen vlak.
- **Waarom:** een naam met een of twee letters per regel is niet te lezen, en schuiven was al de afspraak voor een tabel die niet past.
- **Alternatieven:** minder kolommen tonen na "Toon meer"; kleinere letters in de eerste kolom.
- **Keuzes bij het bouwen:**
  - Het geldt in een `DataTable.More` met alle kolommen: geopend, of zonder JavaScript.
    Een gesloten tabel en een tabel zonder "Toon meer" breken af zoals eerst, zodat ze niet breder worden dan hun kaart.
  - Het geldt ook voor de tabellen met `hf-bar-table` in `DataTable.More`, zoals die van Alle spelers.
  - De rijkop en de kop van de eerste kolom hebben daar `overflow-wrap: break-word` en `hyphens: manual`, en wat erin staat neemt dat over.
  - Een woord dat langer is dan het vlak breekt nog.
    De tekst in de cel is daarvoor hoogstens zo breed als het vlak min de ruimte aan beide kanten (`100cqi`).
    Een extra element om de tekst in elke rijkop was het alternatief; dan verandert de opbouw van elke tabel.
  - Met grote letters op een smalle plek komt de naam van een speler of een land onder zijn vlag als hij er niet naast past.
    Zo krijgt het woord de hele breedte van de cel; de vlag telt dan niet mee.
    De grens is een blok smaller dan 12 keer de lettergrootte, zodat de vlag bij gewone letters naast de naam blijft.
    De vlag altijd onder laten vallen als er geen ruimte is, was het alternatief; dan staat ook bij gewone letters de vlag boven de langste naam.
  - Een vlag heeft daar geen `max-inline-size` in procenten, omdat Safari de kolom anders een vlag te smal maakt.
  - De afbeelding van een kaart (`CardShare`) doet niet mee, omdat een plaatje niet kan schuiven.
    Daar breken de namen af zoals eerst, en staat op de afbeelding wat er eerst ook op stond.
    `data-open` uit de kopie halen was het alternatief; in een smal vlak, zoals Toeschouwers tegen een club, verdwijnen dan kolommen uit het plaatje.
- **Later:** sinds 1 december 2026 geldt dit voor een naam ook zonder knop, en ook buiten "Toon meer" (#1850); zie _Een naam in een tabel breekt ook zonder knop alleen bij een spatie of streepje_.
  Met kolommen achter de knop en op de afbeelding van een kaart breken de namen af zoals eerst.
- **Later:** sinds 14 december 2026 geldt "op de afbeelding van een kaart breken de namen af zoals eerst" alleen voor een kaart zonder uitgeklapte tabel (#1852).
  Zie _De afbeelding van een kaart met een uitgeklapte tabel wordt zo breed als de tabel nodig heeft_.
- **Later:** sinds 16 december 2026 blijven de namen op de afbeelding van elke kaart met een tabel heel (#2167).
  Zie _Op de afbeelding van een kaart breekt geen naam middenin_.
