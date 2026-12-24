# Een sorteerknop staat met zijn focusrand binnen het vlak van de tabel

- **Datum:** 17 december 2026
- **Besluit:** een sorteerknop met focus staat met zijn focusrand helemaal binnen het vlak van de tabel, bij gewone tekst, bij tekst op 200 procent en met de tekstafstand van 1.4.12 (#2069).
  - **De tekst van de knop breekt af** als hij breder is dan het vlak: bij een spatie als die er is, en anders waar het woord niet meer past.
    De knop is nooit breder dan het vlak, min de ruimte voor hem en zijn focusrand (`max-inline-size` met `cqi`).
    De tekst staat in een eigen `span`, die smaller mag zijn dan zijn langste woord; het pijltje houdt zijn grootte en blijft bij de tekst.
    Waar de knop al kleiner was dan het vlak, verandert niets: geen kolom wordt smaller en geen kop breekt af die op een regel past.
  - **Het vlak schuift naar elke knop of link die met het toetsenbord de focus krijgt** en niet helemaal te zien is, ook zonder vaste kolommen.
    Een browser doet dat niet voor een knop die half in beeld staat: die blijft half in beeld, met zijn focusrand buiten het vlak.
    `TableScroll` rekent met de rand van het vlak als een vaste kolom dat is, en schuift alleen bij het toetsenbord.
  - **De test staat bij de pagina's** (`apps/site/e2e/sort-buttons.spec.ts`), voor de scheidsrechters en alle seizoenen, op 320 en 390 pixels, in drie standen, en niet alleen bij de CSS.
- **Waarom:** een knop breder dan zijn kolom maakte de kolom, en daarmee de tabel, breder dan het vlak.
  Met tekst op 200 procent was "Scheidsrechter" 248 pixels breed in een vlak van 190.
  Een half pictogram van 24 pixels herken je niet, en de focusrand is dan ook weg (zie _Een sorteerknop met focus is met zijn focusrand helemaal te zien_).
  Alleen een browser meet echte tekstgroottes en kolombreedtes, dus de test staat bij de pagina's.
- **Alternatieven:** het vlak laten meeschuiven met de knop (dan schuift een tabel op een telefoon opzij); `scroll-margin` op de knop (een proef met Chromium liet de knop half in beeld, dus dat helpt niet); alleen een test van de CSS (kan niet meten); een meting in de controle van grote tekst (#1795, die alleen naar het zijwaarts schuiven van de pagina kijkt).
