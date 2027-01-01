# `BarChart.ByWidth` kiest op de breedte van de plek tussen twee grafieken

- **Datum:** 1 januari 2027
- **Besluit:** een grafiek die smal minder plekken toont, geef je in twee versies aan `BarChart.ByWidth`.
  Onder 30rem staat de smalle, vanaf 30rem de brede; de andere is er ook voor een schermlezer niet.
- **Waarom:** Site › Bezoek toont op een telefoon zeven dagen en op een breed scherm dertien (#3066).
  De pagina wordt op de server gemaakt en kent de breedte niet.
- **Alternatieven:** altijd dertien staven, waarbij de getallen op een telefoon niet passen.
  Een script in de browser dat de breedte meet.
