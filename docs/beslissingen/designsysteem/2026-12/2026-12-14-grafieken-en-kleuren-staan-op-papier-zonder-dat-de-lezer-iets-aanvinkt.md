# Grafieken en kleuren staan op papier zonder dat de lezer iets aanvinkt

- **Datum:** 14 december 2026
- **Besluit:** een afdruk houdt de kleuren van grafieken, balken, het veld, rugnummers, labels, gemarkeerde rijen en de kop van de site (#2109).
  `print.css` zet daarvoor `print-color-adjust: exact` op het wortelelement, binnen `@supports`.
- **Waarom:** met lege grafieken is de afdruk niet wat er op het scherm staat.
- **Nadeel:** dit gaat voor de standaardinstelling van de browser en kost meer inkt.
  Een browser die de eigenschap niet kent, laat de achtergronden nog steeds weg.
- **Alternatieven:** een inktzuinige vormgeving met randen en patronen (raakt elke grafiek, kost veel meer werk en lijkt minder op het scherm).
