# De pagina heeft twee kolommen vanaf 52 rem breed én 32 rem hoog, anders één

- **Datum:** 19 november 2026
- **Besluit:** de pagina heeft twee kolommen bij een breedte van minstens 52 rem én een hoogte van minstens 32 rem, anders één.
  Een telefoon in liggende stand (ongeveer 844 pixels breed) is ongeveer 24 rem hoog en krijgt zo één kolom, zoals de kaarten dan ook breder zijn.
  De balk met snelkoppelingen volgt dezelfde grens: hij staat er onder de grens, ook op een liggende telefoon, en de ruimte voor het scrollen (`scroll-padding`) volgt hem.
  De kolommen en de balk wisselen op hetzelfde moment, zoals het besluit over 52 rem al zei.
  De rijen van `BarList` die alleen op een telefoon of alleen op een groot scherm staan, volgen dezelfde combinatie.
  De grens staat uitgeschreven in `page.css` (twee keer, voor de sporen en voor de gebieden), `shortcuts.css` (de balk en de ruimte voor het scrollen), `bar-list.css` en `barWidths` in `followPage.ts`, omdat een media query geen custom property kan gebruiken.
  `page-css.test.ts`, `shortcuts-css.test.ts`, `followPage.test.ts` en de e2e-test van de balk (op 844 bij 390 en 844 bij 800 pixels) houden de getallen gelijk.
  Dit is een media query, want het gaat over het scherm (zie _Een regel over de ruimte van het component is een container query, een regel over het scherm een media query_).
- **Waarom:** de hoogte onderscheidt een liggende telefoon van een klein venster op een computer.
  Rem volgt de tekstgrootte, dus inzoomen geeft ook één kolom (WCAG 1.4.10).
- **Alternatieven:** een hogere breedtegrens (raakt ook tablets en smalle vensters, en breekt de 52 rem); de beeldverhouding (minder voorspelbaar in een smal venster).
- **Later:** vult _De tweede kolom begint bij 52 rem, voor alle pagina's met een zijbalk_ (de grens is niet meer alleen een breedte) en alle besluiten waar "52 rem blijft de grens" staat: lees daar "52 rem breed en 32 rem hoog".
  Het aantal van drie keer in `page.css` in dat besluit is er twee: het gaat om de sporen van `Page.Body` en de gebieden van `Page.Main`.
- **Later:** zie _Een pagina kan de balk "Op deze pagina:" op elke breedte vragen_ (27 december 2026, #2745).
  Een balk die dat vraagt, verdwijnt niet bij deze grens.
