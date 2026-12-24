# De schaal van Doelpunten in een wedstrijd loopt naar boven tot een rond getal met ronde stappen

- **Datum:** 2 december 2026
- **Besluit:** de schaal loopt tot de hoogste van de tien waarden, naar boven afgerond op het eerste getal dat in drie of anders twee gelijke stappen te delen is die zelf rond zijn.
  Een ronde stap is één cijfer met nullen erachter, of 25 met nullen (`goalsScaleOf`).
  - **Voorbeelden:** 12 blijft 12, met lijnen bij 0, 4, 8 en 12; 389 wordt 400, met 0, 200 en 400; vroeg in een seizoen is het hoogste 2, en dan loopt de schaal tot 2.
  - **De lijnen:** de kaart geeft de waarden van de lijnen altijd mee.
    Op een brede kolom staan er zijcijfers bij, en een telefoon heeft er geen.
- **Waarom:** twee staven die dezelfde schaal delen, moeten dezelfde lijnen delen, en lijnen bij 133 en 267 lezen slecht.
  Een stap van 250 laat 401 op 500 uitkomen in plaats van op 600.
  De `marker` in de kop van een tabel is een beslissing van het designsysteem (zie _De kop van een kolom van DataTable kan een marker hebben_ in `designsysteem/`).
- **Alternatieven:** de schaal tot precies de hoogste waarde (lijnen bij rare getallen); altijd vier stappen; een tabel zonder vierkantjes, met alleen de legenda erboven.
