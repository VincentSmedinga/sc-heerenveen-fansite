# Het pictogram blijft aan zijn woord vast met een groep die niet afbreekt

- **Datum:** 25 oktober 2026
- **Besluit:** `Link` en `Button` zetten het pictogram met het laatste woord van de tekst (bij een link) of het eerste woord (bij een knop) in een groep met `white-space: nowrap`: `hf-icon-tail` en `hf-icon-head`.
  Dat doet de functie `attachIcon` in `icon/attachIcon.tsx`, die de tekst bij het laatste of eerste woord splitst.
  Eindigt de inhoud van een link niet met tekst (of begint die van een knop er niet mee), dan krijgt het pictogram een groep voor zichzelf en kan het alleen op een regel komen; de documentatie van `Link` zegt dat de inhoud met tekst moet eindigen.
- **Waarom:** een pictogram dat alleen op een regel staat, hoort bij niets en is niet te begrijpen.
  Een groep zonder afbreking houdt het bij zijn woord, bij 320 pixels breed en bij grote letters.
  Het pictogram heeft geen eigen kleur en geen beweging, dus er is niets anders te regelen.
- **Alternatieven:** een onzichtbaar teken ertussen (een woordverbinder); dat komt in de naam van de link, in een kopie van de tekst en in de test van de naam.
  Het hele label niet laten afbreken; dat laat een lange link over de rand van een smal scherm lopen.
- **Later:** zie _De link onderaan een kaart is `CardLink`, en een controle laat een kale kaartlink niet terugkomen_ in `designsysteem/`; `CardLink` gebruikt `attachIcon` voor zijn pictogram, en een kaartlink kiest dat pictogram zelf.
- **Later:** zie _Een pictogram blijft bij de letter naast zich, en het woord mag afbreken als het niet op een regel past_ in `designsysteem/` (5 december 2026).
  De groep die niet afbreekt, houdt nu alleen de letter naast het pictogram; het woord eromheen breekt af als het langer is dan de regel.
  Het pictogram staat nog steeds nooit alleen op een regel.
