# De scheiding in een ring is een lichte omlijning, in licht en in donker

- **Datum:** 27 oktober 2026
- **Besluit:** de lijn tussen de plakken van een ring is wit in licht en `blue-50` in donker, en heeft een eigen rol in `colour.css`: `--hf-colour-border-chart-slice`, met een waarde voor licht en voor donker via `light-dark()`.
  Ze is een omlijning van de plakken, geen gat in de kleur van het vlak.
- **Waarom:** een doorzichtige lijn tekent niets en scheidt de plakken niet, en de plakken zijn zelf deels doorzichtig.
  De witte lijn op het warme vlak ziet er goed uit (gezien op een scherm door de projecteigenaar).
  In donker was de lijn de kleur van het blauwe vlak en zag er vreemd uit; een lichte lijn volgt hetzelfde beeld als in licht.
  In donker is het `blue-50` en niet puur wit, omdat dat de kleur van de koppen en van het totaal in de ring is: de lijn is dan even licht als de tekst, zonder harder wit.
  In donker heeft de lijn 14,5:1 tegen het vlak van de kaart, 1,7:1 (groen) en 1,9:1 (rood) tegen de volle plak, en 3,0:1 en 3,3:1 tegen de zwakste plak.
- **Hoe:** `.hf-donut-chart-slice` gebruikt de nieuwe rol als `stroke`, en niet meer `--hf-colour-background-surface`.
  In forced colors blijft de lijn `Canvas`.
  De story van `DonutChart` toont de ring op het witte, het zachte en het warme vlak, in licht en in donker; de test van `donut-chart-css.test.ts` eist de nieuwe rol en weigert een kleur van een vlak.
  De zwakste plak (70% van de kleur) haalt 3:1 tegen het warme vlak: in licht 3,05:1 (groen) en 3,75:1 (rood), in donker 4,02:1 en 3,68:1.
  Het verschil met het witte vlak is klein: in licht 3,39:1 en 4,22:1, in donker 4,81:1 en 4,43:1.
- **Alternatieven:** een doorzichtige lijn; die scheidt de plakken niet.
  De kleur van de kaart doorgeven aan de ring met een custom property; dan is de lijn in donker donker, wat de projecteigenaar vreemd vond.
  Een echte opening in de vorm van de ring; die is ingewikkelder (een gelijke breedte over de straal) en heeft nu geen voordeel.
  Puur wit in donker (harder dan de tekst eromheen).
- **Later:** zie _De donutgrafiek verdwijnt uit het designsysteem_ in `designsysteem/` (26 december 2026, #2617): `DonutChart` bestaat niet meer.
