# Een seizoen heeft een eigen adres, `/wedstrijden/2025-26`, en een kiezer die zonder JavaScript werkt

- **Datum:** 29 oktober 2026
- **Besluit:** het lopende seizoen staat op `/wedstrijden`, een ander seizoen op `/wedstrijden/JJJJ-JJ`.
  Een keuzelijst rechts naast de titel van de pagina kiest het seizoen; met JavaScript verstuurt ze het formulier bij een keuze en verdwijnt de knop, zonder JavaScript blijft de knop "Toon" (een GET naar `/wedstrijden/kies`, die doorverwijst).
  De homepage blijft het lopende seizoen.
  Het lopende seizoen begint op 1 juli (zoals `seasonOf`).
  Eerdere seizoenen staan niet in de sitemap en de feeds.
- **Waarom:** een eigen adres per seizoen is te delen en te vinden, en een pad past bij de manier waarop de projecteigenaar de site opdeelt.
  Een keuzelijst schaalt naar de 36 seizoenen vanaf 1990 en werkt zonder JavaScript, zoals de rest van de site.
  De homepage is een nieuwspagina van nu, dus een oud seizoen hoort daar niet.
- **Verversen bij een keuze:** de projecteigenaar wil dat een keuze direct verstuurt.
  Dat is een wisseling van context (WCAG 3.2.2), dus de keuzelijst heeft een uitleg die een schermlezer voorleest, en een oplossing voor het toetsenbord.
- **Alternatieven:** een zoekopdracht (`?seizoen=`), die op elke pagina en bij de schakelaar van #406 werkt zonder omleidingen als #431 de pagina's verplaatst (de projecteigenaar koos het pad).
  Een rij met links (36 seizoenen passen niet).
  Een eigen pagina per seizoen met een lijst (een tik extra).
- **Later:** sinds 26 december 2026 is de knop "Toon" waar JavaScript aanstaat al bij het eerste beeld weg; zie _Kolommen achter "Toon meer" en de knop Toon van de seizoenkiezer zijn meteen weg_ (#2627).
