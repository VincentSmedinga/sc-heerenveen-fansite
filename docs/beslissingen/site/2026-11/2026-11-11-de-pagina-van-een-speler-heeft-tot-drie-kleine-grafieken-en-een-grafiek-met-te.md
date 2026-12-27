# De pagina van een speler heeft tot drie kleine grafieken, en een grafiek met te weinig te zeggen ontbreekt

- **Datum:** 11 november 2026
- **Besluit:** onder de loopbaan staan tot drie kaarten (#1085): een balk per seizoen, zijn doelpunten per kwartier en de uitslagen met hem in het veld.
  - **Per seizoen:** een aanvaller, een middenvelder en een speler zonder linie krijgen "Doelpunten per seizoen", alleen met minstens 5 doelpunten.
    Een verdediger krijgt "Wedstrijden per seizoen" en een doelman "De nul per seizoen", alleen met getallen uit minstens twee seizoenen.
    Een seizoen zonder getal staat er niet in; het oudste staat bovenaan.
    De wedstrijden zijn die van de tabel Per seizoen (`played`).
  - **Per kwartier:** minstens 5 doelpunten met een minuut.
    Een doelpunt in de blessuretijd heeft als minuut de laatste van de helft en telt bij het kwartier ervoor; een doelpunt na de 90e minuut (verlenging) valt weg.
    Een zin zegt van hoeveel doelpunten we de minuut niet kennen.
  - **Uitslagen:** de wedstrijden uit de opstellingen, dezelfde als `lineupMatches`, geteld met `resultOf`, dus een winst op strafschoppen is een winst.
    `CareerMatch` heeft daarvoor de serie (`penaltiesFor`, `penaltiesAgainst`), uit dezelfde leesronde.
  - **De tekst:** een balk is versiering en verborgen voor een schermlezer.
    De getallen staan als tekst: in de lijst per seizoen, als regel onder de kwartieren en als zin bij de uitslagen.
  - **Onderdelen:** `BarList` (liggende balken met naam en getal) en `OutcomeBar` (drie delen) zijn nieuw in het designsysteem; de kwartieren zijn een `BarChart`.
    De balken hebben het blauw van het ontwerp, op een spoor in de kleur van de pagina: het token `--hf-colour-chart-bar` (blauw 500 in licht, 400 in donker, 3:1 tegen de kaart) en de toon `plain` van `BarChart` en `BarList`.
    Het getal van een kwartier staat boven zijn staaf (`label` van `BarChartBar`), de naam eronder; een schermlezer krijgt dezelfde getallen als verborgen tekst.
- **Waarom:** een grafiek laat in één blik zien wanneer een speler op zijn best was en wanneer hij scoort, maar een grafiek van drie getallen vertelt niets.
- **Later:** zie _De grafieken van een speler staan in de zijkolom, in zachte kaarten_ (11 november 2026): de kaarten staan niet meer onder de loopbaan, en het spoor van een balk heeft op een zacht vlak de tint van het spoor van de schakelaar.
- **Later:** zie _Een balk die een aantal toont is groen_ in `designsysteem/` (24 november 2026): de balken zijn niet meer blauw maar groen, en het token `--hf-colour-chart-bar` bestaat niet meer.
- **Later:** zie _`OutcomeBar` wordt `SplitBar`, een balk in delen die zijn getallen kan tonen_ in `designsysteem/` (4 december 2026): de balk van de uitslagen is een `SplitBar` met de aantallen erin.
- **Later:** zie _De regels voor grafieken staan in een hoofdstuk van de checklist, en een test meet de tonen_ in `designsysteem/` (2 december 2026): de getallen per kwartier staan in een zichtbare tabel onder de grafiek, en de verborgen tekst is weg.
- **Alternatieven:** altijd alle drie de kaarten tonen; de kwartieren als tabel; de getallen als zichtbare regel onder de grafiek; het groen van een winst voor de balken (het ontwerp heeft blauw, en groen betekent winst).
- **Later:** zie _De kaarten per seizoen tonen de gespeelde wedstrijden, en de kwartieren staan in twee tabellen_ (23 december 2026, #2493).
- **Later:** sinds 25 december 2026 staan de balken per seizoen er ook met één seizoen, houden ze een rij voor een seizoen zonder cijfer en vraagt Wanneer hij scoort acht doelpunten (#2608); zie _De staven per seizoen op de spelerspagina staan er ook met één seizoen_ en de beslissingen ernaast.
- **Later:** zie _"Doelpunten per seizoen" staat er vanaf één doelpunt_ (27 december 2026): de grens van vijf doelpunten geldt niet meer voor die kaart.
