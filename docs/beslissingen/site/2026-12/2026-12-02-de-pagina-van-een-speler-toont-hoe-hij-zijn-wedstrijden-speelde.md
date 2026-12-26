# De pagina van een speler toont hoe hij zijn wedstrijden speelde

- **Datum:** 2 december 2026, aangevuld op 4 december 2026
- **Besluit:** de pagina van een speler krijgt in de zijkolom een zachte kaart "Hoe hij speelde", direct na de kaart met de uitslagen (#1880).
  Boven staat een balk met de aantallen in de delen, daaronder een legenda, een zin met de aantallen en de regel die zegt hoeveel van zijn wedstrijden de kaart telt.
  De balk en de legenda zijn versiering en verborgen voor een schermlezer; de zin draagt de betekenis, en een kleur is nooit het enige teken.
  - **De delen:** elke wedstrijd waarin hij op het veld stond, telt één keer, in deze volgorde.
    Ingevallen: hij kwam erin, ook als hij later werd gewisseld.
    Weggestuurd: hij kreeg een rode of geel-rode kaart.
    Gewisseld: hij stond in de basis en ging eruit voor een ander.
    De hele wedstrijd: hij stond in de basis, werd niet gewisseld en kreeg geen rood, dezelfde regel als de nul van een doelman.
    De delen tellen op tot het aantal wedstrijden dat de kaart telt.
    `playerSeasonsOf` telt ze per seizoen (`playedHow`), zonder nieuwe vraag aan de database, en `howHePlayedOf` in `apps/site/src/player-charts.ts` telt ze op.
  - **De balk:** De hele wedstrijd, Gewisseld en Ingevallen in één blauw, het sterkst voor de meeste speeltijd, en Weggestuurd in het rood van een rode kaart, achteraan.
    Weggestuurd staat er alleen als het minstens één keer gebeurde, in de balk, de legenda en de zin.
  - **De zin:** "In 74 van zijn 100 wedstrijden speelde hij de hele wedstrijd. 18 keer werd hij gewisseld en 8 keer viel hij in.", met "en 2 keer werd hij weggestuurd" aan het eind als het gebeurde.
  - **De telling:** de wedstrijden van de seizoenen met een opstelling (`lineups` en `some-lineups`), in de competitie die de schakelaar op de pagina kiest.
    De kaart volgt de keuze dus, net als de tabel Per seizoen; de kaart met de uitslagen telt alle competities.
    De regel eronder zegt met `missingData` van hoeveel van zijn wedstrijden we de opstelling niet kennen: die van een seizoen met de cijfers van Wikipedia.
    Met een keuze telt zo'n seizoen niet mee in die regel, want de tabel van Wikipedia splitst de competities niet.
  - **Te weinig om te zeggen:** de kaart ontbreekt bij minder dan 5 wedstrijden met een opstelling.
  - **Op deze pagina:** de kaart heeft een link "Hoe hij speelde", als laatste, net als de kaart op de pagina.
  - **Getallen in de balk:** de kaart met de uitslagen en de onderlinge uitslagen in de Voorbeschouwing tonen nu ook hun aantallen in de balk, zonder legenda: hun zin noemt de delen in de volgorde van de balk.
- **Waarom:** de pagina van een speler laat de uitslagen met hem in het veld al zo zien, en één kaart past waar de tabel vol is.
  De zin geeft de aantallen, de balk laat de verhouding in één blik zien.
  Groen, grijs en rood lezen als goed en slecht, en de hele wedstrijd is niet goed en gewisseld is niet slecht.
- **Alternatieven:** twee kolommen erbij in Per seizoen (te breed op 320 pixels); alleen een zin onder de kerngetallen (zegt niets over invallen); percentages in plaats van aantallen (aantallen kan iedereen narekenen); een balk per seizoen (een nieuw grafiekpatroon, kan later); het groen en rood van de uitslagen hergebruiken; een legenda zonder zin.
- **Later:** de legenda staat niet meer onder de balk maar onder de rijen per wedstrijd, en geldt voor allebei (_De kaart Hoe hij speelde toont per seizoen een balkje per wedstrijd_, 7 december 2026).
  De rest van deze beslissing geldt nog.
- **Later:** de kaart heet nu Wedstrijd voor wedstrijd en staat in de hoofdkolom (_De kaart heet Wedstrijd voor wedstrijd, staat laatst in de hoofdkolom en heeft geen tabel meer_, 23 december 2026).
- **Later:** de zin vervalt, en de balk heeft een grijs deel voor de bank (_Basis of bank heeft één legenda onder de balk, voor balk en rijen samen_ en _De bank is een grijs deel in de balk van Basis of bank_, 26 december 2026).
