# Een knop die openklapt heeft de draaiende pijl achter zijn tekst

- **Datum:** 30 november 2026
- **Besluit:** elke knop met `aria-expanded` of een `summary` die inhoud op de pagina toont en verbergt, heeft de pijl achter zijn tekst (#1761).
  "Laad … meer" niet.
- **Waarom:** zo zie je vooraf dat er iets openklapt, op elke pagina op dezelfde manier.
  "Laad … meer" laadt de pagina opnieuw en kan niet dicht.
- **Alternatieven:** de pijl ook op "Laad … meer"; geen pijl op knoppen en alleen op uitklappers.
- **Keuzes bij het bouwen:**
  - `Button` zet de pijl zelf bij elke knop met `aria-expanded`, met de klasse `hf-button-expands`.
    Zo krijgen `ShowAll` en `DataTable.More` hem, en elke knop die later iets openklapt.
    Een eigen prop was het alternatief; die kan een nieuwe knop vergeten.
  - `DataTable.More` heeft de prop `about`: woorden die alleen een schermlezer achter de tekst hoort, zoals "kolommen van Per competitie".
    Zo hebben twee knoppen "Toon meer" op één pagina een eigen naam (2.4.6).
- **Later:** zie _De pijl op een knop die de inhoud breder maakt wijst opzij_ (30 november 2026): op "Toon meer" van `DataTable.More` wijst de pijl niet omlaag maar opzij.
