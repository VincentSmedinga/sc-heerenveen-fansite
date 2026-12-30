# De pagina met alle scheidsrechters toont de jaren, in de bredere hoofdkolom

- **Datum:** 13 december 2026
- **Besluit:** de tabel op `/wedstrijden/rondom/alle/scheidsrechters` heeft een kolom Jaren tussen Scheidsrechter en gespeeld (#2075).
  - **Alleen de pagina** krijgt de kolom, de kaart Scheidsrechters niet.
  - **De jaren tellen per seizoen**, niet op de datum van de wedstrijd.
    Ze lopen van het beginjaar van het eerste seizoen tot het eindjaar van het laatste, met een wedstrijd van de gekozen competitie (`yearsAtClub`).
  - **De kolom sorteert als een datumkolom:** op het laatste jaar en dan op het eerste.
  - **Op een telefoon staan de jaren onder de naam** (zie _Een kolom van een tabel met cijfers kan onder de naam komen te staan_ in `designsysteem/`).
  - **De pagina staat in de bredere hoofdkolom** (`narrow-side`), met de keuze van competitie onder de regel onder de kop en niets ernaast.
    `ListPage` krijgt dat als keuze (`wide`), standaard uit, dus de andere lijstpagina's blijven zoals ze zijn.
  - **Er komt geen regel bij** over onbekende scheidsrechters: de regel onder de tabel dekt ook de jaren.
- **Waarom:** zonder jaren zie je niet uit welke tijd een scheidsrechter is.
  De kaart heeft weinig ruimte.
  Per seizoen leest de kolom hetzelfde als bij Meeste seizoenen in de selectie.
  Onder de naam blijven de cijfers op een telefoon in beeld.
  Onder de regel blijven de vijf keuzes op één rij.
- **Alternatieven:** de kolom ook op de kaart; het jaar van de eerste en de laatste wedstrijd; op een telefoon een kolom waarop je kunt sorteren; de keuze rechts van de kop, waar ze in de smalle zijkolom onder elkaar komt.
- **Later:** zie _Een lijstpagina heeft het adres van haar thema met één Nederlands woord, ook als ze alle seizoenen telt_ (13 december 2026, #2076): de pagina staat op `/wedstrijden/rondom/scheidsrechters`.
- **Later:** zie _De scheidsrechters in Nederland staan op aantal wedstrijden, op een eigen kaart en pagina_ (20 december 2026, #2244): ook de kaart heeft de kolom Jaren, en op een telefoon staat die in een eigen kolom in plaats van onder de naam.
- **Later:** zie _Op een middelbreed scherm staan twee kolommen in gelijke helften_ (30 december 2026, #2937):
  een lijstpagina met `wide` heeft de verdeling `wide-list`, en neemt van 52 tot 66 rem de hele breedte.
