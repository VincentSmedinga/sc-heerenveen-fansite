# Het vlak om een tabel schuift alleen opzij

- **Datum:** 1 december 2026
- **Besluit:** het vlak van een tabel (`TableScroll`) schuift nooit omhoog of omlaag (#1843).
  Het heeft `overflow-y: hidden`, en wat erin staat maakt het niet hoger dan de tabel.
- **Waarom:** een vlak dat ook maar 1 pixel omhoog kan schuiven, vangt de veeg die voor de pagina bedoeld is.
  Beide maatregelen samen werken in elke browser en voorkomen dat het terugkomt.
- **Alternatieven:** alleen `overflow-y: hidden` (de pixel blijft, en we kunnen Safari op iOS niet zelf nabootsen); alleen de melding verplaatsen (iets anders kan het later terugbrengen); `touch-action: pan-y` (dan kun je de tabel niet meer opzij vegen); `overscroll-behavior: contain` (houdt de veeg juist in het vlak vast); alleen een schuifvlak maken als de tabel breder is (helpt niet bij een geopende lange tabel, en zonder JavaScript weet de browser dat niet).
- **Keuzes bij het bouwen:**
  - De pixel kwam van de melding na het sorteren (`role="status"`), die onder de tabel stond.
    Ze heeft de klasse `hf-data-table-status` en staat bovenaan in het vlak (`inset-block-start: 0`).
    Ze blijft in het vlak en achter de tabel in de code, dus een schermlezer hoort en vindt haar zoals eerst.
    De melding buiten het vlak zetten was het alternatief; dan verandert de opbouw van elke tabel die sorteert.
    `inset-block-start: 0` voor alles met `hf-visually-hidden` ook: dat raakt elk verborgen element van de site.
  - De CSS schrijft `overflow: auto hidden`, de korte vorm die de lintregels vragen.
  - De verhalen van `DataTable` eisen in een echte browser dat het vlak niet hoger is dan het zelf is en `overflow-y: hidden` heeft.
