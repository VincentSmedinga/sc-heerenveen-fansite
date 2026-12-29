# `CardColumns` zet met `row` alle kaarten in één rij vanaf 40 rem

- **Datum:** 29 december 2026
- **Besluit:** `CardColumns` krijgt `row`: alle kaarten naast elkaar, even breed en even hoog, waar de plek 40 rem breed is, en anders onder elkaar (#2890).
  `Page.Main` krijgt in `areas` een `fill`: de rij van het brede raster die de extra hoogte van een lange kolom opvangt.
- **Waarom:** van de kaarten op de pagina van een wedstrijd kan er elk ontbreken, en de kolom van 43,5 rem moet er drie naast elkaar houden.
  `columns={3}` doet dat pas vanaf 52 rem, en een smalle pagina van 38 rem moet ze onder elkaar houden.
- **Alternatieven:** `columns` kiezen naar het aantal kaarten; een eigen raster in de site.
