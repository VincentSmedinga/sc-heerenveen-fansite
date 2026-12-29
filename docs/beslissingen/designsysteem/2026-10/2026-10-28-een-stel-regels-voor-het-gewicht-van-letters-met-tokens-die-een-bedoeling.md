# Eén stel regels voor het gewicht van letters, met tokens die een bedoeling uitdrukken

- **Datum:** 28 oktober 2026
- **Besluit:** het gewicht van letters volgt vier regels: nadruk is 700, rangorde gebruikt eerst maat, kleur en lettertype, de huidige plek in een balk is 200 zwaarder dan de rest, en gewicht beweegt niet bij aanraken.
  Componenten gebruiken alleen tokens voor het gewicht, en een test weigert een kaal getal.
  De tokens noemen de bedoeling en mogen dezelfde waarde hebben.
  De nieuwskop blijft op 500.
  Het gewicht van de huidige plek geldt ook voor de balk "Op deze pagina" (700 tegen 500), en voor de huidige pagina in het submenu en in het menu in de footer (600 tegen 400).
- **Waarom:** er was geen regel, dus elke nieuwe plek koos een getal: 23 van de 53 regels waren een kaal getal.
  De regel van 200 verschil volgt uit de metingen: een stap van 100 is op 16 pixels nauwelijks te zien.
  Tokens met een bedoeling maken duidelijk waarom een waarde gekozen is, en een test voorkomt dat de getallen weer uit elkaar lopen.
  De nieuwskop is de regel waarvoor mensen komen, dus iets meer gewicht helpt bij het scannen.
- **Hoe:** `tokens/typography.css` heeft `--hf-figure-font-weight` (700), `--hf-name-font-weight` (600) en de paren `--hf-menu-…`, `--hf-submenu-…` en `--hf-anchor-…`, elk met een huidige plek.
  `--hf-headline-font-weight` is 500.
  Geen token voegt een nieuw gewicht toe; ongeveer 25 regels kregen een token met dezelfde waarde.
  `weight-css.test.ts` leest de CSS van alle componenten en faalt bij een kaal getal bij `font-weight`, zoals `motion-css.test.ts` dat voor tijden doet.
  `fonts.css`, de definities van de tokens en de CSS van de documentatie vallen erbuiten.
  De zichtbare wijzigingen zijn: de huidige link van de balk "Op deze pagina" (500 naar 700), de huidige pagina in het submenu en in het menu in de footer (700 naar 600), `legend` en `dt` (700 naar 600), "Uitgesteld" (600 naar 700) en de foutmelding bij een veld (500 naar 700).
  De huidige link van de balk "Op deze pagina" wisselt van gewicht terwijl de bezoeker scrolt, zonder overgang.
  De regels staan op de pagina Typografie in Storybook, onder "Afspraken".
- **Alternatieven:** alleen de regels opschrijven, zonder tokens (goedkoper, maar de getallen lopen weer uit elkaar).
  Tokens naar waarde noemen, zoals `--hf-weight-600` (zeggen niet waarvoor).
  De huidige plek in de balk "Op deze pagina" laten zoals hij is (de regel zou dan een uitzondering hebben).
  Het gewicht van de huidige link verbergen met een onzichtbare dikke kopie, zodat de rij niet verspringt (extra opmaak bij elke link, en de site laadt bij elke klik toch een nieuwe pagina).
- **Later:** vervangt delen van vier eerdere besluiten; zie de **Later:**-regels bij _Voorlopig heeft de kop van een nieuwsregel de maat van gewone tekst en gewicht 500_, _Het hoofdmenu is 16 tot 18 pixels en wordt vetter, de huidige pagina nog vetter_, _De balk met links naar de kaarten volgt de pagina_ en _Het hoofdmenu en het submenu zijn één `nav` tussen de `header` en de `main`, met een geneste lijst_.
- **Later:** zie _In een tabel is vet voor het kerngetal, niet voor onze club of een achternaam_.
  Nadruk (700) blijft de regel, maar in een tabel is hij alleen nog voor het kerngetal en de rij met het totaal; koppen en rijkoppen zijn 600.
- **Later:** op 9 november 2026 is het menu in de header lichter: `--hf-menu-font-weight` 500 en `--hf-menu-current-font-weight` 700, nog steeds 200 verschil (zie _Koppen op gewicht 700, een steilere schaal en een lichter menu_).
- **Later:** zie _Een kleine titel bij een grafiek of formulier is halfvet_: ook de titel van een `DonutChart` en een `MarkRow` en de legenda van `ScoreGrid`, `PickList` en `RatingScale` zijn nu 600.
- **Later:** sinds 27 december 2026 is `--hf-figure-font-weight` 600; zie _Elk cijfer staat op gewicht 600, ook in tabellen en wedstrijdlijsten_ (#2768).
- **Later:** sinds 29 december 2026 is een rijkop die alleen context is niet halfvet; zie _Een rijkop die alleen context is, is niet halfvet_ (#2859).
