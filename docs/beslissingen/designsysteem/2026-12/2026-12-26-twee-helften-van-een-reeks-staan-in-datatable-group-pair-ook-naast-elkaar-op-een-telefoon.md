# Twee helften van een reeks staan in `DataTable.Group pair`, ook op een telefoon naast elkaar

- **Datum:** 26 december 2026
- **Besluit:** de twee tabellen van Doelpunten per kwartier staan in `DataTable.Group` met `pair` (#2616).
  - De tekst is kleiner, de cellen staan dichter op elkaar en de vlakjes zijn kleiner.
  - Elke tabel is minstens 9rem breed; passen er geen twee, dan staan ze onder elkaar.
  - Past een tabel dan nog niet, bij grote tekst, dan schuift ze binnen haar eigen blok en niet de pagina.
- **Waarom:** met de gewone maten passen de twee tabellen met "voor" en "tegen" in woorden niet naast elkaar op 390 pixels.
- **Alternatieven:** `CardColumns compact`, dat ook op 320 pixels twee kolommen maakt; `rowLength`, dat de tabellen niet laat schuiven; altijd onder elkaar.
- **Later:** zie _Elke tabel op de publieke site heeft dezelfde ruimte opzij_ (30 december 2026): de tabellen houden de gewone tekst en ruimte, en staan op een telefoon onder elkaar.
