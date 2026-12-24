# Een tabel met vaste kolommen schuift niet als ze in haar vlak past

- **Datum:** 14 december 2026
- **Besluit:** `TableScroll` meet een tabel met `stickyColumns` zonder de regels voor de vaste kolommen (#2079).
  Past ze zo, dan schuift ze niet.
  - **Een kenmerk op het vlak:** tijdens het meten staat `data-measuring` erop.
    Elke regel in `data-table.css` die aan de `tabindex` hangt, slaat zo'n vlak over, en een nieuwe regel doet dat ook.
  - **De `tabindex` blijft tijdens het meten staan**, want zonder laat Chromium de focus los.
  - **De plek komt terug:** na het meten zet `TableScroll` terug hoe ver het vlak opzij stond.
  - **De pagina blijft staan:** tijdens het meten staat `overflow-anchor: none` op de pagina.
    Zonder de regels is de tabel even hoger.
    WebKit volgde dan een regel die omlaag schoof, en liet de pagina op een andere plek achter.
  - **Alleen als het nodig is:** een tabel die al past of geen vaste kolommen heeft, meet `TableScroll` zoals eerst.
- **Waarom:** de server stuurt het vlak altijd als een vlak dat kan schuiven.
  De kleinste breedte van de naam gold dan bij het eerste meten.
  Daardoor bleef een tabel schuiven die zonder die breedte paste.
  Op de breedtes waar ze nu past, staan er wel meer namen op twee regels.
- **Alternatieven:** de kleinste breedte weghalen (bij de Eredivisie op een telefoon staan dan 18 van de 33 clubs op twee regels, tegen nu 4); de kleinste breedte verlagen (de fout verschuift naar andere vensters); de `tabindex` even weghalen (de focus gaat verloren).
- **Later:** bij het afdrukken meet `TableScroll` elke tabel nog een keer, op de ruimte van het vel (#2112); zie _Op papier schuift een tabel niet, en een te brede tabel wordt kleiner_.
