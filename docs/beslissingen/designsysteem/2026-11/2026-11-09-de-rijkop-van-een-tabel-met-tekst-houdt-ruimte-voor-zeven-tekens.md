# De rijkop van een tabel met tekst houdt ruimte voor zeven tekens

- **Datum:** 9 november 2026
- **Besluit:** in een `DataTable` met tekst is een rijkop minstens zeven tekens breed (`min-inline-size: 7ch` in `data-table.css`).
- **Waarom:** een rijkop breekt overal af waar dat moet, zodat een lang pad de pagina niet breder maakt.
  Naast kolommen vol tekst kneep de tabel daardoor een korte rijkop samen: het seizoen `2025/26` op `/beheer/kwaliteit` brak in tweeën (#972).
  Zeven tekens is zo'n seizoen.
- **Alternatieven:** het afbreken per tabel uitzetten met een prop; de rijkop nooit laten afbreken (een lang pad maakt de pagina dan breder dan een telefoon).
- **Later:** sinds 1 december 2026 breekt een rijkop met een link of een naam alleen tussen woorden (#1850); zie _Een naam in een tabel breekt ook zonder knop alleen bij een spatie of streepje_.
  De zeven tekens blijven.
- **Later:** zie _Een rustige rijkop houdt geen ruimte voor zeven tekens_ (13 december 2026, #2072).
  De zeven tekens blijven voor elke andere rijkop.
