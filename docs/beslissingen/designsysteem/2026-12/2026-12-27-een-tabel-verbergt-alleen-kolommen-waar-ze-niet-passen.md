# Een tabel verbergt alleen kolommen waar ze niet passen

- **Datum:** 27 december 2026
- **Besluit:** de tabellen die op een telefoon passen, tonen daar alle kolommen, zonder knop "Toon meer" (#2721).
  - **Een stap erbij:** `'narrower'` verbergt een kolom onder 19,25rem, tussen `'narrow'` (21rem) en `'narrowest'` (18rem).
  - **Niet krapper:** de cellen houden hun ruimte opzij, zoals op 30 november 2026 is besloten.
  - **Welke kaart wat:** "Onze uitslagen tegen …" heeft `'narrower'` met punten en `'narrowest'` zonder.
    Seizoenen in cijfers en Stadions hebben `'narrower'`, en het toernooi in Europa, Per seizoen, heeft `'narrowest'`.
- **Waarom:** de tabellen waren smaller dan de kaart op een telefoon van 360 tot 390 pixels, en verborgen toch kolommen.
- **Nadeel:** bij de keuze Beker of Europa heeft Stadions op 390 pixels iets te weinig plaats voor de langste namen.
  Een lang woord in een naam kan daar over twee regels gaan.
- **Alternatieven:** krappere cellen voor die tabellen (dat gaat tegen de regel van 30 november 2026 in); alleen "Onze uitslagen" aanpassen; de drempel van 25rem voor elke tabel verlagen (de brede tabellen schuiven dan opzij); met JavaScript meten of de tabel past (de knop verschijnt dan pas na de meting).
- **Later:** zie _Een cijfertabel met hoogstens vier cijferkolommen zet niets achter "Toon meer"_ in `site/` (28 december 2026): Per seizoen en `PlayerFiguresTable` zetten bij hoogstens vier cijferkolommen niets achter de knop.
