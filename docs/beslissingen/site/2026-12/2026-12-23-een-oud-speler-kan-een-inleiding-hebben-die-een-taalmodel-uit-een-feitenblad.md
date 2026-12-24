# Een oud-speler kan een inleiding hebben die een taalmodel uit een feitenblad schreef

- **Datum:** 23 december 2026
- **Besluit:** boven de cijfers van een speler staat een inleiding als `apps/site/src/player-introductions.json` er een heeft voor zijn adres of een ouder adres (#2434).
  Een sessie schrijft haar uit een feitenblad dat code uit de database berekent, met dezelfde code als de pagina.
  Code controleert de getallen, datums, uitslagen en namen.
  `apps/site/src/player-introductions.md` zegt hoe.
- **Waarom:** het geeft een speler met een verhaal meer dan cijfers, en code kan de feiten controleren.
  Een tabel, een beheerscherm of een sleutel voor een API is niet nodig.
- **Nadeel:** een tekst verandert niet mee met de gegevens.
  De opdracht `introductions check` noemt de teksten van wie het feitenblad is veranderd.
- **Alternatieven:** zinnen uit sjablonen in code (vlak en steeds hetzelfde); met de hand schrijven; een tabel met een veld in het beheer; de host die zelf de API aanroept.
- **Later:** zie _Een inleiding noemt alleen volledige totalen_ in `redactie/` (23 december 2026): het feitenblad heeft alleen nog volledige totalen en ook vaste voetbalfeiten (#2444).
- **Later:** zie _Ook de huidige selectie krijgt een inleiding, die elk kwartaal wordt ververst_ in `redactie/` (24 december 2026): niet alleen een oud-speler.
