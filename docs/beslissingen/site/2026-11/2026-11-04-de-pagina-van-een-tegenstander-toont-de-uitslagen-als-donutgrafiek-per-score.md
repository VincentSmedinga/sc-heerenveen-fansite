# De pagina van een tegenstander toont de uitslagen als donutgrafiek per score

- **Datum:** 4 november 2026
- **Besluit:** de zijkolom van de pagina van een tegenstander krijgt, direct onder "Onze uitslagen tegen …", de kaart "Hoe vaak welke uitslag": dezelfde kaart als op de pagina Wedstrijden, met een plakje voor elke uitslag, voor alle gespeelde wedstrijden tegen die club (#690).
  De kaart is er vanaf één gespeelde wedstrijd, met "Gebaseerd op …", en niet voor een club waartegen we niet speelden.
  - **Dezelfde code:** `ScoreCountsView` in `src/MatchViews.tsx` is de kaart, met de zin, de grafiek en de tabellen; `ScoreCountsCard` (Wedstrijden) en `ClubScoreCountsCard` (de club) geven hem alleen de aantallen en de regel eronder.
    `countScores` in `src/matches.ts` telt en sorteert de uitslagen voor allebei.
    Er komt geen nieuw onderdeel in het designsysteem.
  - **De regel eronder** is die van de andere kaarten van de pagina, `BasedOnSince`, ook bij één gespeelde wedstrijd.
    Het id van de kop, `hoe-vaak-welke-uitslag`, botst niet met dat van een andere kaart van de pagina.
- **Waarom:** de projecteigenaar wil dezelfde grafiek als op Seizoen.
  De twee kaarten over onze uitslagen horen bij elkaar, en het warme vlak laat de kaarten in de zijkolom afwisselen met het zachte vlak.
  Een kaart blijft zichtbaar bij weinig wedstrijden en zegt waarop hij rust (zie _Statistieken komen als kaarten op Wedstrijden, voor de Eredivisie, met "Gebaseerd op"_).
- **Alternatieven:** alleen drie plakjes voor winst, gelijk en verlies (herhaalt de tabel van "Onze uitslagen" en lijkt niet op Seizoen); de kaart in de hoofdkolom boven de lijst (duwt de wedstrijden naar beneden); de kaart pas tonen vanaf drie wedstrijden (een nieuwe regel die nergens anders op de site geldt).
- **Later:** zie _De kaart "Hoe vaak welke uitslag" toont de aantallen in de tabelkoppen, de competities in een tabel en de doelpunten in een diagram_ (4 november 2026): de regel onder de kaart is niet meer `BasedOnSince` maar de korte vorm van het aantal wedstrijden, en de zin boven de grafiek is weg.
- **Later:** de kaart heet nu Uitslagen geteld en staat op de pagina van een club op het zachte vlak, niet meer op het warme (#2597; zie _De kaarten die de regel voor warm en sterk duidelijk breken, krijgen nu hun vlak_ in `designsysteem/`, 25 december 2026).
- **Later:** zie _Bij weinig wedstrijden toont de pagina van een tegenstander een zin in plaats van een vorm_ (25 december 2026): de kaart is er pas vanaf vier gespeelde wedstrijden, en de ringen vanaf acht (#2607).
- **Later:** zie _Uitslagen geteld is een balk en drie tabellen, zonder ring_ (25 december 2026): de kaart toont de uitslagen niet meer als donutgrafiek.
- **Later:** zie _De donutgrafiek verdwijnt uit het designsysteem_ in `designsysteem/` (26 december 2026, #2617): `DonutChart` bestaat niet meer.
