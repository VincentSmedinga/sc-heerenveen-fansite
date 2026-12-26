# De lijn is licht met een rand in de kleur van de kaart in donker, en donker met een witte rand in licht

- **Datum:** 27 oktober 2026
- **Besluit:** de lijn is 2 pixels, met een rand van 5 pixels.
  In licht is de lijn donker (blue-900) met een witte rand.
  In donker is hij licht (blue-50) met een rand in de kleur van de kaart (blue-800 op de warme kaart).
  Twee nieuwe rollen: `--hf-colour-chart-line` en `--hf-colour-chart-line-edge`.
  De lijn tegen een gelijkspelstaafje haalt in donker 1,92:1.
  De rand ertussen haalt 4,02 tot 5,94:1 en draagt de scheiding, zoals de rand van de taartgrafiek zijn stukken scheidt.
  De sterkte van de staafjes (70% en 80%) blijft.
- **Waarom:** een lichte lijn zonder rand haalt in donker 1,99:1 tegen een gelijkspelstaafje.
  Een donkere lijn in donker valt weg.
  Zwakkere staafjes in donker (50 tot 65%) zouden afwijken van de tabelbalk en de taartgrafiek.
- **Alternatieven:** een vaste rand van blue-950 (lijkt op een schaduw).
  Geen rand (faalt tegen een gelijkspel).
  Een rand die altijd de kleur van de kaart volgt, wat vraagt dat `Card` zijn kleur in een eigenschap zet.
- **Later:** zie _In donker zijn de vier vlakken van een kaart vier stappen van hetzelfde blauw_: de rand is in donker nu blauw-700, de kleur van het warme vlak, en haalt 4,25:1 of meer tegen de staafjes van een gelijkspel.
- **Later:** zie _Een gelijkspel is in donker grijs_ (25 december 2026): tegen de grijze staven haalt de rand in donker 3,8:1 of meer.
