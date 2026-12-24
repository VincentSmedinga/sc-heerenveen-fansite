# De kolommen van `/wedstrijden` zijn even breed

- **Datum:** 26 oktober 2026
- **Besluit:** de hoofdkolom en de zijbalk van `/wedstrijden` zijn allebei 31 rem breed, met 2 rem ertussen.
- **Waarom:** de projecteigenaar vindt twee even brede kolommen rustiger dan 30 en 32 rem.
  De stand in de zijbalk heeft sinds het wegvallen van de kolommen voor de doelpunten minder breedte nodig, en met de balk (zie _De stand toont alleen gespeeld en punten, en de volledige stand heeft een balk voor de punten_) ook de kolom met gewonnen, gelijk en verloren niet meer.
- **Hoe:** `Page.Sidebar` met `wide` zet de sporen op twee keer `minmax(24rem, 31rem)`, zodat ze op elke breedte even breed zijn (eerst was het `minmax(20rem, 30rem)` en `minmax(24rem, 32rem)`); de rest van de regels uit _/wedstrijden heeft een zijbalk van 32 rem met de stand en de uitslagen_ blijft.
  Andere pagina's houden 38, 2 en 24 rem.
- **Alternatieven:** 30, 2 en 32 rem laten, zoals in #283 (de zijbalk is breder dan de hoofdkolom); 32 en 30 rem (de tabel past er met de balk beter in, maar het programma wordt breder dan nodig).
- **Later:** zie _De kaarten van een zijbalk staan standaard onder elkaar, naast elkaar is een optie_.
  `wide` zet alleen de sporen op twee keer 31 rem; de cellen onder elkaar zijn nu de standaard van elke zijbalk, en de regel `.hf-page-sidebar-wide` voor de kolommen van de cellen is vervallen.
- **Later:** zie _De tweede kolom begint bij 52 rem, voor alle pagina's met een zijbalk_.
  De twee kolommen staan naast elkaar vanaf 52 rem en niet meer vanaf 56 rem, en de sporen krimpen tot 20 rem in plaats van 24 rem, zodat ze ook passen naast de inkeping van een telefoon in liggende stand.
