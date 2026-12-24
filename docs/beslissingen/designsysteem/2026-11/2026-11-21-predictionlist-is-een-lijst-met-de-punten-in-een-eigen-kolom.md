# PredictionList is een lijst met de punten in een eigen kolom

- **Datum:** 21 november 2026
- **Besluit:** de lijst van wat een supporter voorspelde is een component, `PredictionList` (`Componenten/Weergave`), geen tabel en geen `ShortLine`.
  Een rij heeft drie regels: de dag klein, de twee clubs met de uitslag en wat de supporter voorspelde.
  De punten staan rechts, als getal met "punten" eronder, of de stand van de wedstrijd ("Nog niet gespeeld", "Bezig", "Afgelast") als er geen punten zijn.
  De uitslag breekt nooit af: de clubnamen krimpen en worden ingekort, de uitslag houdt zijn breedte.
- **Waarom:** een rij leest als één zin, en de punten moeten ook op een telefoon in één blik te vinden zijn.
  Een tabel met vier kolommen past niet naast twee clubnamen op 390 pixels.
- **Alternatieven:** een `DataTable` (de clubnamen krijgen een kolom met te weinig ruimte); een `ShortLine` (heeft geen kolom voor de punten).
- **Later:** de rij toont de wedstrijd nu als echte `Match` en kort clubnamen niet meer in (zie _De rij van PredictionList zet de punten en de voorspelling rechts_).
- **Later:** de rij is op 22 november 2026 veranderd (#1559): de competitie staat achter de dag op de metaregel, "Nog niet gespeeld" vervalt, en rechts staan de punten met je voorspelling "3–4 (1–2)" (zie _De rij van PredictionList zet de punten en de voorspelling rechts_).
