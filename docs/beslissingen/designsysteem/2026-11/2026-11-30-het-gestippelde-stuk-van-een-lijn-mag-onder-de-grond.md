# Het gestippelde stuk van een lijn mag onder de grond

- **Datum:** 30 november 2026
- **Besluit:** een waarde van `apart` in `BarChart.Trend` onder 0 wordt onder de grond getekend, in de ruimte van de getallen (#1771).
  De gewone lijn blijft op of boven de grond.
  - De laag voor de aanwijzer reikt even ver onder de grond als de lijn en ligt daar boven de getallen.
  - `axis.from` noemt de eerste plek met een getal.
    Dat getal begint bij zijn streepje, en de andere tellen vanaf daar: om de tien op een smalle grafiek en om de vijf op een brede.
    Het getal een stap na het eerste vervalt, want het eerste reikt verder.
    De laatste plek krijgt dan geen eigen getal.
- **Waarom:** een kort stuk onder de schaal kost zo geen eigen hoogte, en er staat geen getal onder.
- **Alternatieven:** de pagina zelf over de grafiek laten tekenen (dan klopt de schaal niet meer vanzelf); de grafiek zelf laten uitrekenen welke getallen onder de lijn vallen (veel meer regels voor één kaart).
- **Later:** sinds 10 december 2026 dunt de grafiek ook deze getallen uit waar ze elkaar raken, en staan die om de vijf pas vanaf de breedte waarop ze passen (#1794); zie _Bij weinig ruimte toont een grafiek minder getallen onder de as_.
  Het eerste getal dat bij zijn streepje begint, blijft gelden.
