# Een tabel verbergt alleen kolommen waar ze niet passen

- **Datum:** 27 december 2026
- **Besluit:** de tabellen die op een telefoon passen, tonen daar alle kolommen, zonder knop "Toon meer" (#2721).
  - **Een stap erbij:** `'narrower'` verbergt een kolom onder 19,25rem, tussen `'narrow'` (21rem) en `'narrowest'` (18rem).
  - **Krappere cellen:** een tabel met zo'n kolom heeft onder 22rem minder ruimte opzij in de cellen.
  - **Welke kaart wat:** "Onze uitslagen tegen …" heeft `'narrower'` met punten en `'narrowest'` zonder.
    Seizoenen in cijfers en Stadions hebben `'narrower'`, en het toernooi in Europa, Per seizoen, heeft `'narrowest'`.
- **Waarom:** de tabellen waren smaller dan de kaart op een telefoon van 360 tot 390 pixels, en verborgen toch kolommen.
  Met de langste stadionnamen past Stadions op 390 pixels alleen met de krappere cellen.
- **Alternatieven:** alleen "Onze uitslagen" aanpassen; de drempel van 25rem voor elke tabel verlagen (de brede tabellen schuiven dan opzij); met JavaScript meten of de tabel past (de knop verschijnt dan pas na de meting).
