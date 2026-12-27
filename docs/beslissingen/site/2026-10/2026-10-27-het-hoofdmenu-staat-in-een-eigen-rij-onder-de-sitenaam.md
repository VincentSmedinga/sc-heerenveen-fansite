# Het hoofdmenu staat in een eigen rij onder de sitenaam

- **Datum:** 27 oktober 2026
- **Besluit:** het hoofdmenu staat in een eigen rij onder het logo, met een dunne lijn erboven (1 pixel, blue-200 op 35%).
  Alle onderdelen staan in blue-50 (14,5:1 in licht en 11,4:1 in donker op de header), gewicht 500 en een lettergrootte die meegroeit met het venster (`clamp(1rem, 0.86rem + 0.69vw, 1.25rem)`: 16 pixels op 320 pixels breed, 20 pixels vanaf 900 pixels), met 1 rem tussen de onderdelen en minstens 44 pixels hoog.
  De huidige pagina heeft dezelfde tekstkleur en een rode streep van 3 pixels op 0,35em onder de tekst, zonder afbreking bij letters met een staart.
  Forum staat rechts en houdt zijn pictogram; er staat geen scheidingslijn tussen de onderdelen.
  Hoe een onderdeel eruitziet onder de muis, ingedrukt of bezocht, blijft zoals het was, behalve dat de streep onder de muis nu op dezelfde plek staat als de rode streep van de huidige pagina (0,35em onder de tekst, zonder afbreking).
- **Hoe:** de header is een raster met twee kolommen, de eerste voor het logo en de tweede voor de themaknop, en het menu beslaat beide kolommen op een eigen rij.
  Zo staat het menu op elke breedte onder het logo, ook als er naast het logo plek over is, en blijft het in de kolom van de pagina, in lijn met de inhoud.
  Forum staat rechts doordat het laatste onderdeel van het menu in de header een automatische marge aan het begin heeft.
  Tussen de lijn en het menu zit 0,25 rem, en onder het menu 0,4375 rem.
  Boven het logo zit 0,75 rem, tussen het logo en de lijn 0,25 rem en tussen het logo en de knop 0,5 rem, zodat de header ongeveer 128 pixels hoog is op een breed scherm.
  Op 320 pixels past "FANSITE sinds 1997" door die 0,5 rem net op één regel; met 1 rem miste het 2 pixels, en kwam "sinds 1997" op een eigen regel.
  `text-wrap: balance` op de tekst van het logo verdeelt de regels over de breedte.
  Het logo staat in de link om het logo bovenaan de regel (`vertical-align: top`), zodat de link zo hoog is als het logo en niet als een regel tekst: daarvoor zat er 7 pixels onder het logo.
  Een flexcontainer om het logo zou de onderstreping van de link op het logo doorgeven, dus het logo blijft een inline-element.
  Op 390 pixels staan de vier onderdelen op één rij; op 320 pixels gaat Forum naar een tweede rij en blijft rechts staan.
- **Waarom:** naast het logo had het menu weinig ruimte, vooral op een smal scherm, waar het onder het logo ombrak.
  Een eigen rij geeft elk onderdeel dezelfde plek op elke breedte.
- **Alternatieven:** het menu naast het logo houden; dan blijft de ruimte krap.
  Of de onderdelen in het halfvet houden (gewicht 600) of in een eigen, lichtere balk zetten; de eigenaar koos op het canvas voor een lijn erboven, en bij het bouwen voor gewicht 500 (eerst 400).
  Of grotere afstanden tussen de onderdelen; dan valt Forum op 390 pixels op een tweede rij.
  Of het menu inklappen achter een knop op een smal scherm; dat verbergt de belangrijkste links.
- **Later:** vervangt de opmaak van _Het hoofdmenu begint met Nieuws, en de huidige pagina krijgt een rode streep_ (22 oktober 2026): halfvet en de lichtblauwe kleur zijn gewicht 500 en de lichtste kleur geworden.
- **Later:** zie _Het hoofdmenu is 16 tot 18 pixels en wordt vetter, de huidige pagina nog vetter_ (27 oktober 2026) voor de maat en het gewicht: nu 600 en 16 tot 18 pixels, en de huidige pagina op 800 met zijn rode streep.
- **Later:** zie _Het hoofdmenu en het submenu zijn één `nav` tussen de `header` en de `main`, met een geneste lijst_ (28 oktober 2026): het menu staat niet meer in de `header` maar in een `nav` direct erna, op hetzelfde blauw.
  De rij, de lijn erboven, de afstanden, het gewicht en de maten blijven zoals ze zijn.
- **Later:** zie _Het hoofdmenu krijgt een knop "Meer" bij zes of meer onderdelen_ (28 oktober 2026): een menu met zes of meer onderdelen en een `moreLabel` heeft op een smal scherm de knop "Meer" in plaats van een rij die omloopt.
  Bij vijf onderdelen of minder blijft de rij zoals hij was, en de knop "Meer" is een knop in de rij, geen menuknop die alles verbergt.
- **Later:** zie _Ruimte komt uit vijf stappen, met gemiddeld als vaste keuze_ (31 oktober 2026): de ruimte boven het logo is 1 rem, niet 0,75 rem.
  De ruimte onder het logo en naast de knop blijft 0,25 en 0,5 rem, nu als `--hf-space-xs` en `--hf-space-s`.
- **Later:** zie _Onder 30rem staan de onderdelen van het hoofdmenu gelijk verdeeld over de breedte_ en de twee besluiten daarna in `designsysteem/` (30 november 2026): onder 30rem staat Forum niet meer apart en vult elke rij de breedte.
  Forum alleen op een tweede rij staat daar links.
  Vanaf 30rem blijft Forum rechts, met 1 rem tussen de onderdelen.
- **Later:** zie _"Sinds 1997" staat achter het motto in de footer, niet meer in het logo_ en _De knoppen in de header gaan naar een volgende rij als het logo de ruimte nodig heeft_ in `designsysteem/` (30 november 2026): "sinds 1997" staat niet meer in de header, en de header is geen raster meer.
- **Later:** zie _Indrukken en focus delen één vorm in alle navigatie_ (27 december 2026): ingedrukt ziet een onderdeel er niet meer uit zoals eerst, maar krijgt het een vulling.
