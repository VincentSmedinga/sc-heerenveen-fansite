# Twee keer geel in een wedstrijd telt als 1 gele en 1 rode kaart

- **Datum:** 26 december 2026
- **Besluit:** krijgt een speler in een wedstrijd geel en daarna geel-rood, dan telt dat overal als 1 gele en 1 rode kaart (#2638).
  - Eén functie zegt hoe de kaarten van een wedstrijd tellen: `cardsCounted` in `@fansite/shared/match-report`, met hoogstens 1 geel en 1 rood.
    Speeltijd, de kaart Per seizoen en de lijst met kaarten van een speler gebruiken haar.
  - Op de lijst blijft zo'n wedstrijd één regel, "Gele en rode kaart", die voor twee kaarten telt.
  - De wedstrijdpagina toont beide kaarten.
  - Onder de tabellen staat "Twee keer geel in een wedstrijd telt als 1 gele en 1 rode kaart."
- **Waarom:** de tweede gele kaart wordt de rode, en de pagina van een speler telde het al zo.
  De site telde zo'n wedstrijd op drie manieren.
- **Alternatieven:** 2 gele en 1 rode kaart, zoals Alle spelers telde.
