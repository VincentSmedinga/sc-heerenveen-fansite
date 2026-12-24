# De pagina Bezoek toont de laatste 30 dagen, en de tabel is een component van het designsysteem

- **Datum:** 26 oktober 2026
- **Besluit:** `/beheer/bezoek` is alleen voor een beheerder; een moderator krijgt "niet gevonden", zoals bij de artikelen.
  De pagina toont de totalen van de laatste 7 en 30 dagen, elke dag van de laatste 30 dagen (een dag zonder teller als 0, de nieuwste bovenaan) en de 20 meest bekeken pagina's van die 30 dagen.
  Een totaal van bezoekers is de som van de dagen, want de teller kent een bezoeker alleen binnen een dag; de pagina zegt dat.
  Een dag is een dag in Nederland, zoals de teller hem bewaart.
  Zonder één geteld bezoek staat er een zin in plaats van de tabellen.
  De tabellen zijn een nieuw component, `DataTable`: een echte `table` met een bijschrift dat alleen een schermlezer krijgt, kolomkoppen en rijkoppen met `scope`, en getallen aan het eind uitgelijnd.
  De kolom met paginaweergaven heet "Weergaven": "Paginaweergaven" breekt niet af en maakte de pagina op 320 pixels te breed.
- **Waarom:** de sjablonen van de site hebben geen HTML (ESLint dwingt dat af), dus een tabel moet een component zijn.
  Een component met `caption`, `columns` en `rows` is klein en past op meer pagina's van het beheer, zonder dat elke pagina zelf een tabel met koppen en `scope` bouwt.
  Dagen zonder teller als 0 tonen houdt de tabel gelijk van lengte en laat zien dat er die dag niets was.
  De som van de dagen is het enige totaal dat we eerlijk kunnen geven zonder bezoekers langer dan een dag te onthouden.
- **Alternatieven:** een moderator de cijfers laten zien (de cijfers zijn voor wie de site beheert, en de issue vraagt om beheerders); een grafiek (staat buiten het issue, en een tabel werkt overal en met een schermlezer); alleen dagen met een teller tonen (de tabel verspringt en een gat valt niet op); `StandingsTable` hergebruiken (die is voor de stand, met afkortingen en een eigen gebied dat zijwaarts scrolt).
- **Later:** sinds 22 december 2026 telt de site niet meer zelf (zie _De site telt zelf geen bezoeken meer_ in `redactie/`): de pagina Bezoek en haar tabel zijn weg; `DataTable` en `BarChart` blijven in het designsysteem.
