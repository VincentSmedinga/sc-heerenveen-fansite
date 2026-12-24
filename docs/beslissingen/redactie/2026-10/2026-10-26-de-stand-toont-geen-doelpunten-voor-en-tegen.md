# De stand toont geen doelpunten voor en tegen

- **Datum:** 26 oktober 2026
- **Besluit:** de stand toont de kolommen DV (doelpunten voor) en DT (doelpunten tegen) niet meer, op elke pagina.
  De tabel heeft positie, club, gespeeld, gewonnen, gelijk, verloren, doelsaldo en punten, met de koppen #, Club, G, W, G, V, D en P.
  `StandingsTable` heeft de kolommen en de eigenschappen `goalsFor` en `goalsAgainst` van een rij niet meer; het doelsaldo blijft, met de afkorting D in plaats van DS.
  De database en de importer veranderen niet: de importcontroles gebruiken de doelpunten voor en tegen, dus ze blijven bewaard.
- **Waarom:** de projecteigenaar koos dit.
  Zo past de tabel in de zijbalk van 32 rem van `/wedstrijden`, waar ze met alle kolommen 23 pixels te breed was voor haar gebied, en scrolt ze op een telefoon minder ver.
  Het doelsaldo zegt wat supporters het eerst willen weten van de doelpunten.
- **Alternatieven:** de naam van de club laten afbreken (de rij van een lange naam wordt hoger); een bredere zijbalk (dan wordt de hoofdkolom smaller dan het programma nodig heeft); de scroll laten staan.
- **Later:** zie _De punten staan voor het doelsaldo in de standtabel_.
  De volgorde van de kolommen is nu #, Club, G, W, G, V, P en D.
- **Later:** zie _De stand toont alleen gespeeld en punten, en de volledige stand heeft een balk voor de punten_.
  De kolommen W, G, V en D zijn vervallen: de kolommen zijn nu #, Club, G en P.
- **Later:** zie _Alle tabellen gebruiken één stel afkortingen voor hun kolommen_.
  Het doelsaldo heet nu S in plaats van D.
