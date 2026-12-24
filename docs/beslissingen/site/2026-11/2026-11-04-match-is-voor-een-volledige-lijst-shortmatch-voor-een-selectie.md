# `Match` is voor een volledige lijst, `ShortMatch` voor een selectie

- **Datum:** 4 november 2026
- **Besluit:** de site kiest `Match` voor een volledige lijst (een seizoen, een competitie, alle wedstrijden tegen één club) en `ShortMatch` voor een selectie: een lijst of kaart die op een eigenschap uit de wedstrijden kiest, of een stuk van een lijst (#693).
  `ShortMatch` staat nooit voor een volledige lijst, en een lijst mengt de twee niet.
  - **`Match`** is de standaard voor Programma, Uitslagen, de wedstrijden tegen een tegenstander en de wedstrijden op de homepage.
  - **`ShortMatch`** is voor de wedstrijden waarin we de nul hielden, de laatste vijf wedstrijden bij Reeksen, de benoemde wedstrijden bij Uitersten en Onze uitslagen, en de grootste overwinning en nederlaag op de pagina van een club.
  - **De pagina van een club** toont daarom ook de gespeelde wedstrijden als `Match`, in dezelfde lijst als de komende, nieuwste eerst.
    De regel "seizoen · competitie" boven een gespeelde wedstrijd is weg: de competitie en de ronde staan in de regel, en de dag heeft het jaar (`withYear` van `matchMoment`), zodat een wedstrijd uit een eerder seizoen te herkennen is.
    Een gespeelde wedstrijd toont wat hij bij Uitslagen toont: de doelpuntenmakers waar we ze kennen, verlenging en strafschoppen, en onder de lijst staat de legenda van de afkortingen.
  - **Dezelfde code:** de kaart gebruikt `MatchLine` en `MatchLegend` van `src/MatchViews.tsx`, zoals Uitslagen, en geen tweede kopie.
    `listClubMatches` geeft daarvoor ook de aantekening, de stand na 90 minuten en de doelpuntenmakers, met dezelfde hulpfunctie als `listSeasonMatches`.
    Het jaar staat bij de dag van elke gespeelde wedstrijd op deze pagina, ook in het lopende jaar, want de pagina loopt over seizoenen; een komende wedstrijd houdt de dag zoals Programma.
- **Waarom:** een lijst met twee soorten regels leest onrustig, en wie alle wedstrijden tegen één club bekijkt, wil dezelfde gegevens (competitie, ronde, doelpuntenmakers) bij elke wedstrijd.
  De korte regel past bij een selectie, waar de uitslag genoeg is en de kaart klein moet blijven.
  Een keuze op doel, niet op welke gegevens nodig zijn, want dat bepaalt niemand per lijst.
- **Alternatieven:** `ShortMatch` voor alles op de pagina van een club (het onderdeel kent geen wedstrijd die nog komt, en competitie, stadion en tijd zouden verdwijnen); de gemengde lijst laten zoals ze is (de projecteigenaar wil dat niet); alle `ShortMatch`-plekken ook `Match` maken (de kaarten van Statistieken worden lang voor een uitslag die ze al geven).
- **Nadeel:** de pagina van een club met veel wedstrijden wordt langer, omdat een `Match` meer ruimte neemt dan een `ShortMatch`.
  Een grens aan de lengte of "Laad meer" is een eigen issue als dat nodig blijkt.
- **Later:** zie _Overal een `Match`, en `ShortMatch` vervalt_ (14 november 2026): de selectie gebruikt sindsdien ook `Match`, en `ShortMatch` bestaat niet meer.
- **Later:** zie _De wedstrijden van een club staan bladerend, tien per pagina_ (6 november 2026): de lijst is nog steeds volledig, maar verdeeld over pagina's, en de pagina heeft een balk "Op deze pagina:".
- **Later:** sinds 13 december 2026 heeft elke gespeelde wedstrijd haar jaartal, op welke pagina ook, en is `withYear` weg (zie _Een gespeelde wedstrijd heeft altijd haar jaartal_ in `redactie/`).
