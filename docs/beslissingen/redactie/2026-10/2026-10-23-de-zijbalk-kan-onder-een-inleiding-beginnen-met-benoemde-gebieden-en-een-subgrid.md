# De zijbalk kan onder een inleiding beginnen, met benoemde gebieden en een subgrid

- **Datum:** 23 oktober 2026
- **Besluit:** `Page.Main` krijgt een eigenschap `intro` voor een inleiding, zoals de kop en de inleiding van een pagina.
  Op een breed scherm begint de zijbalk onder die inleiding, naast de eerste cel eronder.
  De inleiding is zo breed als de hoofdkolom.
  `Page.Body` tekent die opbouw met benoemde gebieden, en `Page.Main` is dan een subgrid in de rijen, met de inleiding en de cellen elk in een eigen `div`.
- **Waarom:** de `h1` moet in de `main` blijven, want met de landmarks sla je het menu over (2.4.1).
  De `aside` moet buiten de `main` blijven.
  axe controleert allebei, met `region` en `landmark-complementary-is-top-level`.
  Alleen met een subgrid weet `Page.Body` dan hoe hoog de inleiding is.
  Een subgrid zet elk kind in een eigen rij, dus de cellen eronder staan samen in één `div`.
  De eigenschap zet die `div` er zelf omheen, zodat een pagina hem niet kan vergeten.
  Benoemde gebieden laten de opbouw zien als een tekening.
  Met regelnummers, `grid-row: 2` op de zijbalk, sprong de zijbalk in Chromium en WebKit naar de eerste kolom: een raster plaatst een item met een vaste rij als eerste.
  Een inleiding zo breed als de hoofdkolom houdt de regels zo lang als _Een pagina van 64 rem, met kolommen van 36, 4 en 24 rem_ koos.
- **Hoe:** `:has()` kiest de opbouw, dus een pagina zonder inleiding houdt het raster van nu.
  Op een smal scherm zijn er geen gebieden nodig: de zijbalk volgt in de bron op de `main` en staat daaronder.
  Alleen een `Page.Body` met een inleiding krijgt gebieden, want een leeg gebied houdt zijn rij en zijn ruimte.
  De `main` beslaat beide rijen, dus een pagina met een inleiding maar zonder zijbalk heeft niets leeg: de cellen staan onder de inleiding zoals onder een eerste cel.
  Staan er geen cellen onder de inleiding, zoals op Onze bronnen zonder bronnen, dan laat `page.css` de lege `div` voor de cellen weg en beslaat de `main` één rij: de zijbalk staat dan één tussenruimte onder de inleiding, niet twee.
- **Alternatieven:** een inleiding over de volle breedte, met `Page.Main` als subgrid in beide richtingen.
  Die werkt, maar de `main` ligt dan onder de zijbalk, en een lange inleiding loopt over de hele pagina.
  Of de inleiding naast de `main` in `Page.Body`; dan staan de `h1` en de inleiding buiten de landmarks.
  Of `Page.Body` als de `main`; dan staat de `aside` in de `main`.
  Of een onderdeel `Page.Intro`, met een tweede onderdeel om de cellen; dan schrijft elke pagina die twee zelf.
  Of een vaste marge boven de zijbalk; die klopt niet meer bij een langere inleiding of als je inzoomt.
- **Later:** zie _Een pagina is een raster met benoemde gebieden, met een werkbalk onder de kop_ en _De oude opbouw van een pagina is weg_ (#1182): `intro`, de subgrid en `Page.Sidebar` bestaan niet meer.
  De kop is een cel met het gebied `head`, en wat naast de hoofdinhoud staat is een `Page.Section`.
