# De openbare pagina's gebruiken het raster met benoemde gebieden

- **Datum:** 12 november 2026
- **Besluit:** alle openbare pagina's met een zijkolom, een filter of een kiezer gebruiken `Page.Main` met `areas` uit #1179 (#206, #1180).
  - **De gebieden:** `pageAreas` in `apps/site/src/page-areas.ts` maakt ze: de kop, de werkbalk, de cellen van de hoofdinhoud en de cellen ernaast, die vóór of na de hoofdinhoud staan in de bron.
    Wat vóór staat, staat op een telefoon boven de hoofdinhoud: het filter op `/nieuws` en `/nieuws/podcasts`, de stand op `/wedstrijden` en de samenvatting op `/tegenstanders/[club]`.
  - **Kaarten onder elkaar:** de kaarten van de zijkolom staan samen in één `Page.Section` met een naam.
    De kaarten van de hoofdinhoud krijgen elk een eigen gebied (`Page.Cell` met `area`), of staan samen in een `Page.Section` als een component zelf meerdere cellen maakt of het aantal kaarten wisselt.
  - **De werkbalk:** de seizoenskiezer en de schakelaar staan in `Page.Toolbar`, op Wedstrijden, Cijfers, Spelers, Tegenstanders en de pagina van een speler.
    Op de pagina van een speler is dat alleen de schakelaar, en de tabel Per seizoen heeft hem niet meer in de kaart.
  - **De balk "Op deze pagina:" volgt de bron:** op `/wedstrijden` staat de stand dus eerst (`matchShortcutsOf`).
  - **Geen `aside`:** de pagina's hebben geen landmark `complementary` meer; elke sectie heeft een naam die een schermlezer voorleest.
- **Waarom:** zie #206.
  Een cel uit de zijkolom kon op een telefoon niet vóór de hoofdinhoud staan zonder `order`, en de seizoenskiezer in de titel nam de plek van de kop in.
- **Alternatieven:** per pagina eigen rijen voor de hoofdinhoud (een hoge kaart naast de zijkolom rekt dan de rij op); een `Page.Section` voor elke hoofdkolom (te veel landmarks).
- **Later:** zie _De werkbalk staat naast de kop, boven de tweede kolom_ (16 november 2026): de werkbalk staat vanaf 52 rem niet meer onder de kop, over de hele breedte, maar in de tweede kolom, in de rij van de kop.
  Onder 52 rem blijft de volgorde kop, werkbalk, inhoud.
  De terugkeerlink op de pagina van een speler staat in een gebied van zijn eigen.
- **Later:** zie _Wedstrijden heeft geen kaart Laatste wedstrijd meer, en Uitslagen staat bovenaan de tweede kolom_ (17 november 2026): in het lopende seizoen staat de stand op `/wedstrijden` niet meer vóór maar na de uitslagen, en de balk begint met Programma.
