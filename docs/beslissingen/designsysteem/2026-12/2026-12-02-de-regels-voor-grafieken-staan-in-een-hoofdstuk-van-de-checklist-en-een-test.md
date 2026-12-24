# De regels voor grafieken staan in een hoofdstuk van de checklist, en een test meet de tonen

- **Datum:** 2 december 2026
- **Besluit:** `docs/toegankelijkheid.md` heeft een hoofdstuk Grafieken (#1874).
  Een test in `chart-css.test.ts` meet de tonen `positive`, `neutral`, `negative` en `plain` op elk vlak van een kaart, in licht en donker, en faalt onder 3:1.
  - **Laagste waarden:** 3,03:1 in licht (`positive` en `plain` op de sterke kaart) en 3,68:1 in donker (`negative` op de sterke en de warme kaart).
  - **Groen tegen rood:** `positive` en `negative` verschillen onderling ongeveer 1,2:1 in licht en 1,1:1 in donker.
    Dat blijft onder 3:1 tot #1875 er een tweede teken bij zet.
    De test legt dat vast en faalt er niet op.
  - **Geforceerde kleuren:** een deel zonder tekst krijgt een systeemkleur als vulling.
    Een deel met een getal blijft open, met een rand: de browser tekent daar een vlak achter tekst.
    Op het veld heeft de schijf van sc Heerenveen een dikkere rand dan die van de tegenstander, en de boog van de minuten is een masker.
- **Waarom:** de regels stonden verspreid in drie beslissingen, en niemand toetste ze.
  Met `forced-color-adjust` zou een gevulde schijf met een getal kunnen blijven, maar die eigenschap is geen Baseline.
- **Alternatieven:** de regels in de beslissingen laten staan (een review vindt ze daar niet); een test per grafiek (dan meet je dezelfde tonen vele malen).
