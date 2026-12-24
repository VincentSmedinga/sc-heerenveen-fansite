# Het designsysteem hangt van geen pakket van de Fansite af

- **Datum:** 30 november 2026
- **Besluit:** de afhankelijkheid loopt één kant op, van de site, de database en de importer naar het designsysteem (#1779).
  De functies die een getal opmaken, `formatNumber` en `formatPercent`, staan daarom in het designsysteem.
  Wie ze buiten het designsysteem gebruikt, haalt ze uit `@fansite/design-system/number`.
- **Waarom:** het designsysteem is ook zonder de Fansite te gebruiken, en tekst opmaken hoort bij wat het toont.
- **Alternatieven:** de functies in `packages/shared` (dan hangt het designsysteem van de Fansite af); in de database een eigen regel (dan staat de opmaak op twee plekken).
