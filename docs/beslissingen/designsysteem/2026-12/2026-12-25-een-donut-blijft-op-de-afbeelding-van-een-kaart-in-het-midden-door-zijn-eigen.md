# Een donut blijft op de afbeelding van een kaart in het midden door zijn eigen stijl

- **Datum:** 25 december 2026
- **Besluit:** `.hf-donut-chart` en `.hf-donut-chart-total` krijgen naast `margin-inline: auto` ook een `justify-self` van `center`.
  Bij het totaal staat die in `place-self: start center`.
- **Waarom:** de afbeelding van een kaart neemt de stijlen over die de browser uitrekent.
  Voor een vak in een grid met `margin: auto` noemen Chromium en Firefox een marge van 0, dus op de afbeelding viel de centrering weg (#2603).
  Het zijn twee regels, en alleen de donut heeft het probleem.
- **Alternatieven:** na het kopiëren de marges zelf uitrekenen in `makeCardImage.ts` (meer code, en de browser zegt niet of een marge `auto` was); een andere bibliotheek (veel werk, met nieuwe risico's).
- **Later:** zie _De donutgrafiek verdwijnt uit het designsysteem_ (26 december 2026, #2617): `DonutChart` bestaat niet meer.
