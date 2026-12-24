# De kaarten van een zijbalk staan standaard onder elkaar, naast elkaar is een optie

- **Datum:** 26 oktober 2026
- **Besluit:** `Page.Sidebar` zet haar cellen standaard onder elkaar, op elke breedte.
  De eigenschap `split` zet ze naast elkaar zodra er twee van 16 rem met 2 rem ertussen passen, zoals ze tot nu toe deden.
  `/bronnen` kiest `split`.
- **Waarom:** twee kaarten naast elkaar werken voor kleine kaarten, zoals op `/bronnen`, maar kaarten met lijsten, zoals de discussies en de podcasts op de homepage, worden er smal en krap van.
  Een standaard die voor de meeste pagina's goed is, en een keuze voor de pagina die er baat bij heeft, is eenvoudiger dan een regel die op elke pagina moet worden afgezet.
- **Hoe:** de regel met `repeat(auto-fit, minmax(min(16rem, 100%), 1fr))` is nu `.hf-page-sidebar-split`, en de zijbalk houdt één spoor.
  De regel `.hf-page-sidebar-wide` voor de kolommen van de cellen is vervallen, want dat is nu de standaard; `wide` maakt de zijbalk alleen nog breder, met dezelfde sporen als eerst: 38, 2 en 24 rem voor een gewone zijbalk en 31, 2 en 31 rem voor een brede.
  De zijbalk staat nog na de hoofdkolom in de bron, zonder `order`, en de benoemde gebieden voor een pagina met een inleiding blijven gelden.
- **Alternatieven:** de verdeling in twee kolommen helemaal weghalen (`/bronnen` verliest iets wat goed werkte); de verdeling als standaard laten en per pagina afzetten, zoals met `wide` (elke nieuwe pagina met lijsten moet eraan denken).
- **Later:** zie _Een pagina is een raster met benoemde gebieden, met een werkbalk onder de kop_ en _De oude opbouw van een pagina is weg_ (#1182): `Page.Sidebar`, het raster met kolommen in `Page.Body` en de eigenschappen `intro`, `wide`, `narrow`, `split`, `start` en `sticky` bestaan niet meer.
  De kolommen zijn de verdelingen uit `layout.css`, en 52 rem blijft de grens.
