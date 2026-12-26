# De cijfers van een speler per seizoen komen uit één module, met de beste bron per seizoen

- **Datum:** 11 november 2026
- **Besluit:** `apps/site/src/player-seasons.ts` rekent voor een persoon per seizoen alle cijfers uit die de pagina van een speler toont (#1082), en elk blok van die pagina leest ze daar: de tabel Per seizoen, de kerngetallen, de loopbaan, de grafieken en de zijkolom.
  Geen blok heeft een eigen vraag aan de database voor een getal dat hier staat.
  - **De bron per seizoen** voor wedstrijden, basis, assists en kaarten, in deze volgorde: (1) de opstellingen, als elke gespeelde wedstrijd van het seizoen een verslag heeft dat `klaar` is; (2) anders de tabel van Wikipedia (`player_season_stats`), als die een rij heeft, met alleen de wedstrijden en assists van de competities van die tabel; (3) anders de opstellingen die er zijn, met de zin "Uit 8 van de 41 wedstrijden van dit seizoen hebben we een opstelling."; (4) anders niets.
    De module geeft de bron per seizoen mee (`source`), samen met het aantal gespeelde wedstrijden en het aantal met een verslag.
  - **Doelpunten** tellen altijd uit `match_goals`: `ours = 1`, `own_goal = 0`, en bij de persoon via `person_id`, `player_id` of `appearance_id`, in één vraag met `or`, zodat elk doelpunt één keer telt.
    Per competitie staan ze ook in `goalsByCompetition`.
    Een seizoen zonder bron en zonder doelpunt heeft er geen cijfer voor: we weten het niet, en het is geen nul.
  - **Assists** zijn de doelpunten (zonder eigen doelpunten) waarvan `assist_appearance_id` bij een opstelling van hem hoort; een geel-rode kaart telt als een gele en een rode.
  - **De nul en de tegendoelpunten** van een doelman tellen alleen wedstrijden waarin hij in de basis stond en niet werd gewisseld, en geen rode of geel-rode kaart kreeg, omdat hij dan niet van begin tot eind speelde.
    Een tegendoelpunt is een doelpunt van de eindstand van de wedstrijd, met verlenging.
  - **Een getal dat we niet hebben** is `undefined` in de module en een streepje in de tabel, nooit een nul.
    Het totaal telt alleen de seizoenen met een cijfer, en de zin onder de tabel zegt dat als het niet elk seizoen is.
- **Waarom:** vijf blokken tonen dezelfde getallen, en twee manieren om ze te tellen geven vroeg of laat twee uitkomsten.
  De bronnen verschillen per seizoen sterk (de opstellingen van 1992/93 tot en met 2005/06, daarna alleen verslagen, en de tabel van Wikipedia voor het huidige seizoen), dus de regel moet op één plek staan.
- **Alternatieven:** elk blok telt zelf uit de database (dubbel werk en verschillende uitkomsten); de tabel van Wikipedia eerst (het lijkt compleet, maar telt alleen twee competities en heeft geen basis en kaarten).
- **Later:** zie _Twee keer geel in een wedstrijd telt als 1 gele en 1 rode kaart_ (26 december 2026, #2638): geel en daarna geel-rood in een wedstrijd telt als 1 gele en 1 rode kaart, niet als 2 gele.
