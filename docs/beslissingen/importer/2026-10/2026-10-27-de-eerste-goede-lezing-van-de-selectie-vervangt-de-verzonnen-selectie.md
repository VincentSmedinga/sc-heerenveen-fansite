# De eerste goede lezing van de selectie vervangt de verzonnen selectie

- **Datum:** 27 oktober 2026
- **Besluit:** de eerste goede lezing van de selectie van een seizoen haalt eerst de spelers van dat seizoen weg, en zet dan de spelers van Wikipedia erin.
  Daarna werkt de import de selectie alleen nog bij.
- **Waarom:** de seed zet een verzonnen selectie, zoals bij de verzonnen wedstrijden.
  Zonder deze regel bleven die spelers voor altijd staan als "niet meer in de selectie", en kon een doelpunt van een echte speler op een verzonnen speler met dezelfde achternaam vallen.
  De import herkent de eerste goede lezing eraan dat `squad_imports` nog geen geslaagde lezing heeft.
- **Alternatieven:** de verzonnen spelers laten staan (rommel in de tabel en kans op een verkeerde koppeling); de verzonnen spelers een eigen seizoen geven (de pagina's tonen dan niets in het lopende seizoen, zoals bij de verzonnen wedstrijden).
- **Later:** de eerste goede lezing laat sinds 10 november 2026 de spelers met de bron `doelpunten` staan: de import van de wedstrijden maakte ze, niet de seed.
  Zie _Een doelpuntenmaker met een eigen pagina wordt een speler van het seizoen_.
- **Later:** de eerste goede lezing laat sinds 10 november 2026 ook de spelers staan die de redactie toevoegde of aanpaste; zie _Wat de redactie van een speler zette, schrijft de import niet over_.
- **Later:** de eerste goede lezing laat sinds 1 januari 2027 ook de spelers staan die de redactie uit de selectie haalde; zie _Wat de redactie uit de selectie haalt, zet geen import terug_.
