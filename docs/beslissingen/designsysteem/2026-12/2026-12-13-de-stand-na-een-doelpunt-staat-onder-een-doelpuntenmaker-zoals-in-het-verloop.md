# De stand na een doelpunt staat onder een doelpuntenmaker zoals in het verloop van een wedstrijd

- **Datum:** 13 december 2026
- **Besluit:** na de minuut staat de stand na het doelpunt: de thuisclub eerst, vet, in de kleuren van een uitkomst voor sc Heerenveen, en alleen als hij zeker is (#2087).
  Een schermlezer hoort "Minuut 78, stand 2 tegen 1, voor", "gelijk" of "achter".
  - **Zeker:** elk doelpunt van de wedstrijd heeft een minuut en de doelpunten van beide clubs samen zijn de uitslag.
    Het is de regel van de pagina van een wedstrijd, ook voor de volgorde in dezelfde minuut; beide staan in `apps/site/src/goal-score.ts`.
  - **Zeker zonder minuten:** geen doelpunt van de wedstrijd heeft een minuut, de tegenstander scoorde niet en elk doelpunt is van deze speler.
- **Waarom:** de stand zegt wat een doelpunt opleverde, en met een onzekere volgorde zou hij fout zijn.
- **Alternatieven:** altijd sc Heerenveen eerst (botst met de uitslag erboven); een gewone, niet vette stand (dan valt een gelijke stand weg in de rustige tekst).
- **Later:** zie _De stand na een doelpunt is in een lijst met wedstrijden gewone tekst_ (14 december 2026, #2099).
  De stand is niet meer vet en niet gekleurd; wat hier staat over de zekerheid en de schermlezer blijft gelden.
