# De tabel van de kaart Eredivisie sinds 1990/91 heeft geen vaste kolommen

- **Datum:** 13 december 2026
- **Besluit:** de tabel van de kaart krijgt geen `stickyColumns` (#2062).
  - Elk woord van een clubnaam staat in `hf-data-table-whole`, zoals een score op de kaart Mijlpalen.
    Een naam breekt zo alleen bij een spatie of na een streepje.
- **Waarom:** met `stickyColumns` was de tabel op 320 pixels 264 pixels breed in een vlak van 254, met punten van vier cijfers.
  Een vaste kolom geeft de naam een kleinste breedte zolang het vlak kan schuiven.
  De server stuurt het vlak zo dat het kan schuiven, dus de tabel bleef te breed en het vlak bleef schuiven.
  Zonder vaste kolommen is de tabel 252 pixels breed in Chromium en 254 in WebKit.
  Met tekst op 200% of de tekstafstand van 1.4.12 schuift de tabel in zijn eigen vlak, en plek en club schuiven dan mee.
- **Alternatieven:** het designsysteem aanpassen (buiten het issue); eigen CSS in de site (die heeft de site niet); alleen `stickyColumns` weghalen (dan brak "Heerenveen" middenin, ook met gewone tekst); de naam als `PlayerName` tonen (met tekst op 200% brak "Heerenveen" middenin); een kolom weglaten of afkorten (het issue vraagt er vier).
- **Later:** sinds 14 december 2026 meet `TableScroll` zonder die kleinste breedte, dus die reden geldt niet meer (#2079).
  De kaart blijft toch zonder `stickyColumns`, want een bezoeker zou bijna niets van het verschil zien.
  Zie _Een tabel met vaste kolommen schuift niet als ze in haar vlak past_ in `designsysteem/`.
