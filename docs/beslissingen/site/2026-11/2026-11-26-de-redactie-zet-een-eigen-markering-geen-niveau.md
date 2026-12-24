# De redactie zet een eigen markering, geen niveau

- **Datum:** 26 november 2026
- **Besluit:** per seizoen staat er een markering "compleet volgens de redactie" los van de spelers (#1675).
  De berekening leest haar en geeft `compleet` met kans 95.
  - De markering staat in de tabel `squad_complete_marks`, met wie haar zette en wanneer.
  - `storeCompleteness` leest haar, dus het beheer, de import en `import:completeness` komen op dezelfde uitkomst.
- **Waarom:** de redactie weet soms dat een lijst heel is terwijl de bron dat niet kan weten.
  Een eigen markering overleeft elke import, en er blijft één regel die het niveau uitrekent.
- **Alternatieven:** de redactie kiest zelf een niveau (een tweede regel naast de berekening).
  Een nieuwe bron bovenaan de lijst (een bron hoort bij een speler, niet bij een seizoen).
