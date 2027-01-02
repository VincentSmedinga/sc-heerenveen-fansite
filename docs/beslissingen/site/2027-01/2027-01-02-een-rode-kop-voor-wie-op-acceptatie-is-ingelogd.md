# Een rode kop voor wie op acceptatie is ingelogd

- **Datum:** 2 januari 2027
- **Besluit:** op acceptatie, en alleen na het inloggen, zijn de kop en het hoofdmenu rood.
  - De kop en het menu zijn `red-900` en de balk met subpagina's `red-800`, in licht en in donker.
  - De ronde knoppen in de kop hebben een pictogram in `red-300` en een vulling en rand van `red-200`.
  - De pagina van de poort, productie en je eigen computer blijven blauw.
- **Waarom:** zo zie je in één oogopslag dat je op de testomgeving bent en niet op de echte site.
- **Gevolg:** `Page` heeft `appearance="acceptance"`.
  De site zet die aan als `SITE_ENV` `acceptance` is en de browser een geldig toegangsbewijs heeft.
- **Alternatieven:**
  - Ook de pagina van de poort en het inloggen rood maken.
    Die zeggen al dat het de testomgeving is, of zijn maar even in beeld.
  - Alleen de bovenste rij rood maken.
    De kop en het menu lezen als één band.
  - Alleen naar `SITE_ENV` kijken.
    Dan is de kop ook rood voor wie de pagina om in te loggen opent.
- **Later:** het zwarte thema gaat voor de rode kop en maakt ook de pagina van de poort en de andere omgevingen zwart; zie _Het zwarte thema gaat vanzelf uit en gaat voor de rode kop_ (2 januari 2027).
