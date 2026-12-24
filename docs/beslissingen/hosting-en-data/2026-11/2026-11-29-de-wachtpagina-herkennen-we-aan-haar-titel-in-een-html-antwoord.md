# De wachtpagina herkennen we aan haar titel in een HTML-antwoord

- **Datum:** 29 november 2026
- **Besluit:** een antwoord is de wachtpagina als `content-type` `text/html` is en de pagina de titel "One moment, please..." heeft.
  De status telt daarbij niet.
  De controle faalt zoals eerder, en zegt erbij dat het de wachtpagina is.
- **Waarom:** de titel is wat we op 29 november 2026 zagen.
  Een andere HTML-pagina krijgt de melding zo niet.
- **Nadeel:** verandert de host de titel, dan meldt het log alleen nog een verkeerd antwoord.
- **Alternatieven:** aan de header `server: openresty` herkennen (die kan ook bij een ander antwoord staan); elke HTML-pagina zo noemen (dan klopt de melding niet bij een pagina _404 Not Found_).
- **Later:** zie _Bij de wachtpagina controleert de deploy vanaf de host_ (29 november 2026): de controle faalt niet meer meteen op deze pagina, maar vraagt eerst vanaf de host.
  Hoe we de pagina herkennen, blijft gelden.
