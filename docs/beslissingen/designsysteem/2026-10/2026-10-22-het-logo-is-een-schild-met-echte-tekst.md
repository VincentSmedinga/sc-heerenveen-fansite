# Het logo is een schild met echte tekst

- **Datum:** 22 oktober 2026
- **Besluit:** het component `Logo` tekent het schild als SVG in de pagina en zet het woordmerk en "sinds 1997" als tekst ernaast, in de typestijl van het woordmerk.
  De SVG-bestanden in `src/assets` blijven bestaan voor plekken buiten de site, zoals een social-afbeelding.
- **Vaste kleuren:** het schild houdt in elk thema dezelfde kleuren (blauw-500, blauw-700, rood-600 en wit), zoals de SVG-bestanden.
  Dat is de uitzondering op de regel om geen primitieve kleuren in componenten te gebruiken: een beeldmerk verandert niet met het thema.
- **Waarom:** de tekst volgt de kleuren van het thema en van de header, dus één component dekt licht, donker en de header.
  De tekstkleuren van de SVG-bestanden voor licht en donker zijn al die van de rollen voor koppen en secundaire tekst.
  Het is ook veel kleiner: ongeveer 2 kB in plaats van 24 kB, omdat de letters in de bestanden omtrekken zijn.
  En een schermlezer en wie kopieert krijgen echte tekst, zoals het besluit over "sc Heerenveen met kleine letters" al veronderstelt.
  Een SVG-bestand importeren werkt bovendien in Vite en in Next.js niet op dezelfde manier.
- **Nadeel:** het woordmerk hangt af van het lettertype.
  Tot dat geladen is, toont de browser een vervangend lettertype (`font-display: swap`).
- **Alternatieven:** de SVG-bestanden als plaatje gebruiken, met een variant per thema en de andere met CSS verbergen.
  Of de bestanden in de pagina zetten, wat 24 kB per pagina kost.
- **Later:** zie _"Sinds 1997" staat achter het motto in de footer, niet meer in het logo_ (30 november 2026): het component en de SVG-bestanden van de Fansite hebben geen "sinds 1997" meer.
  Het woordmerk blijft echte tekst.
