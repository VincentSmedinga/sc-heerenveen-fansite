# Een kaarttitel breekt bij grote tekst met een koppelteken, ook als het venster niet telt als smal

- **Datum:** 28 december 2026
- **Besluit:** een kaart in een cel, een onderdeel of een raster van kaarten is een container (`container: hf-card / inline-size`) (#2799).
  Is ze smaller dan 12em, dan breekt een lang woord in haar kop met een koppelteken, en staat de kop van een kaart met een knop onder die knop.
  Een doorzichtige kaart en een kaart op een andere plek doen niet mee.
- **Waarom:** met alleen grotere tekst, zoals de tekstzoom van Safari of een lettergrootte van 200 procent op `html`, blijft een venster in `em` even breed.
  De mediaqueries in `body.css` en `card.css` gelden dan niet, en op 320 pixels stond er "SPEEL / TIJD / PER / SPELE / R".
  Een container meet in de tekst van de kaart zelf.
  Bij gewone tekst is elke kaart breder dan 12em: op 320, 390, 900 en 1200 pixels veranderden geen maten op de nagekeken pagina's.
  Een doorzichtige kaart houdt haar marges, en een container zou die niet meer door haar heen laten vallen.
  Een kaart die haar breedte uit haar inhoud haalt, zou als container ineenzakken.
- **Alternatieven:** koppeltekens in elke kaarttitel (dan verandert ook gewone tekst); elke kaart een container (dan kan een kaart zonder vaste breedte ineenzakken); de maat met JavaScript meten (meer code voor iets wat CSS kan).
