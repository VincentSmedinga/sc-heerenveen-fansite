# Alleen een grafiek zonder staafjes mag hoger beginnen dan 0

- **Datum:** 23 december 2026
- **Besluit:** `BarChart` krijgt `min`, de waarde op de grond.
  De types staan die alleen toe als elke plek van `bars` `null` is, en het onderdeel negeert hem anders.
  Met een `min` boven 0 staan de getallen aan de zijkant op elke breedte van de grafiek, en niet pas vanaf 24 rem.
  `axis.ts` rekent hun ruimte (2 rem) mee bij de jaartallen onder de grafiek.
- **Waarom:** een staafje dat niet bij 0 begint, liegt over de verhouding.
  Een lijn die weinig beweegt, is vanaf 0 vlak.
  Zonder getallen zou de grond voor 0 worden gelezen.
- **Alternatieven:** `min` voor elke grafiek (staafjes kunnen dan misleiden); een los lijncomponent (veel dubbele code); een gebroken as met een teken (meer ontwerp, en op een smalle kaart nog steeds geen getallen).
