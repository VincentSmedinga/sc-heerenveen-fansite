# De grafieken van een speler staan in de zijkolom, in zachte kaarten

- **Datum:** 11 november 2026
- **Besluit:** de kaarten met grafieken staan in de zijkolom van de pagina van een speler, op het zachte vlak van de andere kaarten daar (#1117).
  - **Volgorde:** Per competitie, dan de balken per seizoen, de doelpunten per kwartier en de uitslagen, dan Vaakst raak tegen, Meer cijfers en Tegen ons, en onderaan de bronvermelding.
    De cijfers per competitie en per seizoen horen bij elkaar en de grafieken lezen als een vervolg erop; de rest zijn feiten over wedstrijden.
    `PlayerAside` krijgt de kaarten als `charts` en zet ze na de competities.
  - **Kleur:** de balken (`--hf-colour-chart-bar`) halen 4,3:1 op het zachte vlak in licht en 5,3:1 in donker, en de delen van de uitslagen 3,2:1 of meer in licht (winst 3,2:1, gelijk 3,8:1, verlies 4,1:1) en 4,4:1 of meer in donker, dus 3:1 voor een balk.
    Alleen het spoor veranderde: in de kleur van de pagina is het op het zachte vlak in licht nauwelijks te zien (1,06:1) en warm op blauw.
    `Card` zet voor een zacht vlak de eigenschap `--hf-card-track` op de bestaande tint van het spoor van de schakelaar (`--hf-colour-background-track`), en `BarList` neemt die over; zonder die eigenschap blijft het spoor de kleur van de pagina.
    Er is geen nieuw token.
  - **Breedte:** `BarList` geeft de naam 4,5em en het getal 2em, en laat de balk de rest; een naam breekt af waar nodig, dus er scrolt niets zijwaarts op 320 pixels.
- **Waarom:** de grafieken horen bij de andere cijfers, en de hoofdkolom blijft voor de tabel en de loopbaan.
- **Alternatieven:** de grafieken in de hoofdkolom houden, op het witte vlak (de eerste keuze, #1085); een eigen token voor het spoor op een zacht vlak (de tint van het spoor van de schakelaar past al); de grafieken onderaan de zijkolom (de uitslagen staan dan ver van de cijfers per competitie).
- **Later:** met weinig ruimte, zoals met tekst op 200% op een telefoon, staat de balk van `BarList` onder de naam en het getal (_Bij weinig ruimte staat de balk van `BarList` onder de naam en het getal_ in `designsysteem/`, 26 november 2026).
- **Later:** na de uitslagen staat de kaart Hoe hij speelde (_De pagina van een speler toont hoe hij zijn wedstrijden speelde_, 4 december 2026).
- **Later:** zie _Een spoor achter een balk is een tint die 1,3:1 haalt, geen 3:1_ in `designsysteem/` (27 december 2026, #2787): `--hf-card-track` is weg, en op een zacht vlak geldt dezelfde tint als op elke kaart.
- **Later:** sinds 28 december 2026 staat de kaart per competitie onder Vaakst raak tegen, na de grafieken (_De kaart per competitie staat bij iedere speler onder de tegenstanders_, #2796).
