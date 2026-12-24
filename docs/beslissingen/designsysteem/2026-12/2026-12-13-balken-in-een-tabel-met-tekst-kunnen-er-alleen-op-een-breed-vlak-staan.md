# Balken in een tabel met tekst kunnen er alleen op een breed vlak staan

- **Datum:** 13 december 2026
- **Besluit:** een kolom van een `DataTable` met tekst kan `bar: 'wide'` hebben (#2072).
  De balken staan er dan alleen waar de tabel minstens 26 rem breed is.
  Daaronder is de kolom als elke andere: geen balk, en de getallen aan het begin.
  De tabel meet haar eigen vlak, dus er is geen `BarPlace` om haar heen nodig.
  Een cel geeft haar aandeel als `share`, en de tabel zet de balk na het sterretje van een voetnoot.
- **Waarom:** bij de clubtopscorers stonden op 390 pixels met balken 26 van de 37 rijen op meer dan één regel.
  26 rem is de grens die de topscorerstabel met de kolom Jaren ook heeft.
  Met het sterretje vóór de balk beginnen alle balken op één lijn.
  Zonder `BarPlace` blijft de ruimte rond de tabel zoals ze was.
- **Alternatieven:** ook balken op een telefoon; het sterretje achter de balk, met bij de andere rijen dezelfde ruimte leeg.
- **Later:** zie _Een kolom met getallen in een tabel met tekst staat rechts_ (22 december 2026, #2385): onder 26 rem is er nog geen balk, maar de getallen staan ook daar aan het eind.
