# Spelers toont ook de doelpuntenmakers aller tijden, als top 10

- **Datum:** 6 november 2026
- **Besluit:** een kaart "Alle tijden" met de eerste tien plaatsen, over alle seizoenen, per persoon, die de schakelaar volgt (#780).
  **Later:** sinds #1101 (11 november 2026) heet de kaart "Sinds 1990/91" en staat het beginseizoen vast in de kop (net als in de balk "Op deze pagina:"), niet meer in de intro; het anker is nu `#sinds-1990-91`: een anker volgt de titel, ook als die verandert, want een oude link brengt een bezoeker nog steeds op de juiste pagina.
  - **Plek:** zacht vlak in de zijkolom van Spelers, direct onder Doelpuntenmakers, met een item "Alle tijden" in de balk "Op deze pagina:" en het anker `#alle-tijden`.
  - **Telling:** `topScorersOf` over de wedstrijden van alle seizoenen, in één query (`listAllMatchGoals`), een uur bewaard.
    Het seizoen van de kiezer verandert de kaart niet.
  - **Plaatsen:** de kaart toont de eerste tien plaatsen, met alle spelers die de tiende delen, in rijen met gelijkstaanden zoals `TopScorersTable` ze toont.
    Valt er iemand weg, dan staat er "De top 10 van N spelers die scoorden".
  - **Vanaf wanneer:** de kaart zegt "Sinds 2010/11", het eerste seizoen met wedstrijden, en wordt vanzelf voller als er meer seizoenen komen.
  - **Fout:** kan de kaart niet worden gelezen, dan blijft ze weg en houdt de rest van de pagina zijn inhoud.
- **Waarom:** de pagina toont één seizoen, en wie wil weten wie de meeste doelpunten maakte sinds 2010/11, vindt dat nergens.
  De persoonskoppeling is er nu.
- **Alternatieven:** de hele lijst (#727, groter).
  Een vaste tien rijen met afkappen van gelijke plekken (willekeurig).
- **Later:** dit vult _Doelpuntenmakers staan op één plek: Spelers_ (6 november 2026) aan: Spelers heeft nu de lijst van het seizoen en de top 10 aller tijden.
- **Later:** zie _Een lijst over alle seizoenen die een kaart afkapt, staat heel op een eigen pagina_ (13 december 2026, #2056): de kaart houdt de top 10, en de hele lijst staat op `/spelers/doelpunten/alle/doelpuntenmakers`, met onder aan de kaart een link erheen.
- **Later:** zie _Een lijstpagina heeft het adres van haar thema met één Nederlands woord, ook als ze alle seizoenen telt_ (13 december 2026, #2076): de hele lijst staat op `/spelers/doelpunten/doelpuntenmakers`.
