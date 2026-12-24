# De formatie staat op de pagina van de wedstrijd bij het team

- **Datum:** 7 november 2026
- **Besluit:** de pagina van een wedstrijd toont de formatie van een team als een korte regel onder zijn naam, "Formatie: 4-3-3"; heeft het team er geen, dan staat er niets (#840).
  Het is eigen administratie, met dezelfde bronvermelding als de rest van het verslag.
- **Waarom:** de lezer ziet bij de opstelling hoe het team stond, zonder dat een verslag zonder formatie iets mist.
- **Keuzes bij het bouwen** (7 november 2026):
  - `MatchLineup` heeft een eigenschap `formation`, een tekst zonder eigen regels: de pagina geeft de waarde zoals het verslag hem bewaarde.
    De regel is een `Text` met de meta-uitvoering onder de kop met de naam van het team, zodat de kop alleen de naam is.
  - Een verslag met een formatie die de regels afkeuren (bijvoorbeeld na een wijziging buiten het formulier om), heeft geen pagina: `checkMatchReport` keurt hem af zoals elke andere fout.
- **Later:** zie _De wedstrijdpagina is optie B, "Het veld"_ (7 november 2026): `MatchLineup` bestaat niet meer en de formatie staat bij de naam van het team boven het veld ("4-3-3" naast de naam, en achter de naam in "Opstelling als lijst"), niet meer als de regel "Formatie: 4-3-3" onder de naam.
- **Later:** zie _De opstelling als lijst staat er alleen voor een team dat niet op het veld staat_ in `designsysteem/` (30 november 2026): "Opstelling als lijst" bestaat niet meer.
  De formatie staat in de kop van de lijst alleen nog bij een team met een formatie die niet past.
