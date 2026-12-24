# Het woordmerk is vloeiend en blijft op één regel

- **Datum:** 21 november 2026
- **Besluit:** het woordmerk schaalt vloeiend met de breedte van het scherm en blijft op één regel (#1491).
  - De lettergrootte is `clamp(1.125rem, 6.667vw - 0.375rem, 2.25rem)` in `--hf-wordmark-font-size`: 18 pixels op 360, 20 op 390 en 36 vanaf ongeveer 630 pixels.
    De ondergrens en de verschuiving zijn in rem, dus een grotere tekstgrootte tilt ze mee en het woordmerk wordt nooit kleiner dan 18 pixels.
  - Het woordmerk mag niet afbreken door een `nowrap`.
    Bij een tekst die veel groter is dan het scherm loopt het woord voor woord door, zodat er niets wordt afgekapt.
  - Het woordmerk en "sinds 1997" zijn twee vakken in een rij die afbreekt (`flex-wrap`), geen tekst met een regelhoogte.
    De hoogte van de kop hangt dan niet af van het lettertype, en de pagina springt niet als dat laadt (de test van de link naar boven zag dat op de runner van CI).
  - Onder 600 pixels staat "sinds 1997" onder het woordmerk, vanaf 600 pixels ernaast.
    De regel staat op één plek, in `logo.css`.
  - De kop is een raster met een kolom voor het logo en een kolom per knop erna, zodat een tweede ronde knop past.
  - Daarmee vervalt `text-wrap: balance` op de tekst van het logo.
    Het deed alleen iets als het woordmerk op een smal scherm afbrak: dan bleef "sinds 1997" achter het laatste woord staan.
    Nu staat "sinds 1997" onder het woordmerk of ernaast, en bij een tekst die zo groot is dat het woordmerk afbreekt, staat het eronder.
    Dat is bewust: de oude plek achter het laatste woord was een gevolg van het afbreken, niet iets wat een bezoeker nodig heeft.
- **Waarom:** op één regel met "sinds 1997" zou het woordmerk op 390 pixels maar ongeveer 14 pixels groot zijn.
  Het woordmerk is ongeveer 10,9 keer zijn lettergrootte breed.
  Zo blijft het leesbaar naast de ronde knoppen.
- **Later:** vervangt de oude regel dat het woordmerk onder 40em vast 28 pixels is en op twee regels mag staan.
- **Alternatieven:** het woordmerk laten afbreken op twee regels; een kleiner vast woordmerk; "sinds 1997" weglaten op een telefoon.
- **Later:** zie _"Sinds 1997" staat achter het motto in de footer, niet meer in het logo_ (30 november 2026): "sinds 1997" staat niet meer onder of naast het woordmerk, en de regel voor 600 pixels is weg.
- **Later:** zie _De knoppen in de header gaan naar een volgende rij als het logo de ruimte nodig heeft_ (30 november 2026): de header is geen raster meer.
  Met de knop voor je account erbij staat het woordmerk van 320 tot 377 pixels op twee regels, en vanaf 377 pixels op één regel.
  Voor #1753 waren het op 390 pixels ook nog twee regels.
  De lettergrootte blijft zoals hij was.
