# De pijl op een knop die de inhoud breder maakt wijst opzij

- **Datum:** 30 november 2026
- **Besluit:** op "Toon meer" boven een tabel wijst de pijl naar het begin van de regel, en op "Toon minder" naar het einde (#1805).
  In een taal van rechts naar links wijst hij dus de andere kant op.
  Knoppen die rijen of tekst openklappen houden hun pijl omlaag en omhoog.
- **Waarom:** de tabel wordt breder, niet langer, en een pijl omlaag belooft meer regels.
  De pijl wijst de kant op waarop de tabel groeit, en bij "Toon minder" de kant waarheen hij krimpt.
- **Alternatieven:** bij "Toon meer" naar het einde van de regel, zoals het issue eerst vroeg; de pijl omlaag houden, zoals bij elke andere knop die openklapt; geen pijl op deze knop.
- **Keuzes bij het bouwen:**
  - `Button` heeft de prop `widens`, die `DataTable.More` zet.
    Dezelfde pijl staat een kwartslag gedraaid en draait bij een klik een halve slag, met dezelfde duur en curve.
    `:dir(rtl)` draait hem om.
