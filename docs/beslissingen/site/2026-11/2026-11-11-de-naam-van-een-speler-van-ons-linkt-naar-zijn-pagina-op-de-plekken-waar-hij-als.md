# De naam van een speler van ons linkt naar zijn pagina, op de plekken waar hij als naam staat

- **Datum:** 11 november 2026
- **Besluit:** de naam van een speler van ons met een pagina is een link naar `/spelers/<naam>` op de kaart Selectie, in de lijsten met doelpuntenmakers en de bijzondere doelpunten op Spelers, in de kaart Doelpuntenmakers op de pagina van een club, en op de pagina van een wedstrijd (de kop, het verloop, de strafschoppenserie, de lijst onder het veld en de wissels) (#1087).
  Een speler van de tegenstander en een naam zonder persoon of zonder pagina blijft gewone tekst.
  **Later:** sinds #1101 (11 november 2026) linkt op Spelers alleen de kaart Selectie en de kaart "Sinds 1990/91"; de andere kaarten tonen de naam zonder link (zie _Op Spelers linkt alleen de selectie, en een doelpuntenmaker is één rij_).
  - **Eén functie:** het adres komt uit `playerAddress` in `src/player-address.ts`, van `persons.slug`; `playerHref` geeft niets bij een persoon zonder naam in het adres.
    Een doelpunt van de tegenstander krijgt nooit een adres (`goalHref`), ook niet van een speler die ooit bij ons speelde.
  - **De hele naam is één link,** met de vlag erin als versiering (`alt=""`) en het rugnummer ernaast.
    Zo heet de link de naam en niet "Nederland Jan Jansen".
    `PlayerName` heeft daarvoor `href`.
  - **Het veld zelf heeft geen links:** de schijven op het veld zijn een tekening die voor een schermlezer verborgen is, op een gekleurde ondergrond.
    De lijst onder het veld noemt dezelfde spelers met een link.
  - **De wissels** zijn één link om de hele regel, omdat de tekening verborgen is voor een schermlezer en een link in verborgen tekst niet kan: de link heet de zin die een schermlezer anders hoort.
    Alleen de naam heeft de kleur en de streep van een link.
  - **De kop van een wedstrijd** heeft de naam als link, en de minuut en het merkje erachter buiten de link.
    Een schermlezer hoort de naam één keer.
- **Waarom:** een pagina die je niet kunt vinden, helpt niemand.
  Alleen onze spelers hebben een pagina (zie _Alleen onze eigen spelers hebben een pagina_).
- **Alternatieven:** de vlag buiten de link (de vlag is dan een apart doel dat nergens heen gaat); de schijf op het veld als link (de kleur van een link haalt het contrast op het gras niet); een link in elke regel van de wissels (een link in verborgen tekst).
- **Later:** zie _De opstelling als lijst staat er alleen voor een team dat niet op het veld staat_ in `designsysteem/` (30 november 2026): de lijst onder het veld is er alleen voor een team dat niet op het veld staat.
  Een basisspeler die alleen daar een link had, heeft die op de wedstrijdpagina niet meer.
- **Later:** zie _Op de wedstrijdpagina linkt elke tegenstander met een spelerspagina naar die pagina_ (23 december 2026, #2472): op de wedstrijdpagina is een tegenstander met een spelerspagina wel een link.
  De lijsten met doelpuntenmakers op andere pagina's linken nog alleen onze spelers.
- **Later:** sinds #2480 (23 december 2026) zijn de spelers op het veld ook links; zie _De spelers op het veld zijn links, met een streep onder de naam die er altijd is_ in `designsysteem/`.
- **Later:** zie _Records van spelers: het getal groot, één regel per speler met de wedstrijd als link_ (8 december 2026): op de kaart Records van Doelpunten is de naam van de speler tekst.
