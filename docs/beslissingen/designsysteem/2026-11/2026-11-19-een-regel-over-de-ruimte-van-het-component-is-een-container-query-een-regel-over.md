# Een regel over de ruimte van het component is een container query, een regel over het scherm een media query

- **Datum:** 19 november 2026
- **Besluit:** een regel die over de ruimte van het component zelf gaat, is een container query: een rooster of rij die smaller wordt in een smalle kolom, een tabel die niet meer past, een kaart met minder binnenruimte.
  Een regel die over het scherm of de pagina gaat, blijft een media query: het paginaraster, de balk met snelkoppelingen, het woordmerk, de marge van de pagina en de navigatie (66 rem en 20em), en alles wat niet over breedte gaat (gedwongen kleuren, hover, afdrukken, minder beweging).
  Een container krijgt altijd een naam (`container-name`), want een naamloze query pakt de dichtstbijzijnde voorouder.
  `container-type: inline-size` laat een element niet meer meegroeien met zijn inhoud: gebruik het alleen op een element met een breedte die van buiten komt.
  Een element kan niet naar zijn eigen breedte vragen, dus de container is een voorouder van het element dat de query gebruikt.
  Wie een regel schrijft, vraagt zich dus eerst af: gaat dit over de ruimte van het component, of over het scherm?
  #1420 (tabellen en paginering), #1421 (rasters en rijen) en #1422 (binnenruimte van een kaart) passen deze afspraak toe op de regels die nu nog een media query zijn.
- **Waarom:** een component weet niet in welke kolom het staat, het venster zegt dat niet (zie _Een smalle nieuwsregel zet de dag en de tijd boven de kop, met een container query_ en _Een tabel om in te vullen wordt een blok per rij waar hij niet past, naar de breedte van de tabel zelf_).
  De pagina en de balk beslissen wel over het venster.
  Browserondersteuning is geen reden om te wachten: Chrome 124, Firefox 125 en Safari 17.4 staan in de browserslist.
- **Alternatieven:** overal media queries (klopt niet in een smalle kolom); overal container queries (de pagina en de balk hebben het venster nodig).
- **Later:** vult de besluiten over de nieuwsregel (23 oktober 2026) en `InputTable` (2 november 2026) aan: ze zijn nu een voorbeeld van de afspraak, niet meer een uitzondering.
