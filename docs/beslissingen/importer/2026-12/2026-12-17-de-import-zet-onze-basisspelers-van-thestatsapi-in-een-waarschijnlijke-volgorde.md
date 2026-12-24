# De import zet onze basisspelers van TheStatsAPI in een waarschijnlijke volgorde

- **Datum:** 17 december 2026
- **Besluit:** de stap zet onze elf basisspelers in de volgorde die het best past bij de verslagen die de redactie van hetzelfde seizoen opsloeg, als begin voor de redactie (#2175).
  Het is één verdeling over de plaatsen van de formatie voor alle elf samen; een plaats uit een andere formatie telt mee naar hoe dicht ze erbij ligt.
  De linie die de bestanden geven (keeper, verdediger, middenvelder of aanvaller) telt voor elke speler een beetje mee, behalve voor een speler met een vaste plaats; een korte lijst in de code geeft een speler een vaste plaats.
  De tegenstander en de bank houden de volgorde van het bestand.
  De wedstrijdpagina toont zo'n verslag nog steeds als lijst, tot een redacteur het opslaat; het beheer zegt dat de volgorde een schatting is.
- **Waarom:** de proef zette vier van de vijf spelers precies goed, wat de redactie veel sorteren scheelt.
  Eén op de drie wedstrijden heeft nog een fout, dus tonen zonder controle past niet bij de regel dat we niet gokken.
- **Alternatieven:** de volgorde van het bestand laten staan (de redacteur sorteert elke wedstrijd helemaal); de waarschijnlijke volgorde meteen op het veld tonen (bezoekers zien dan fouten, en "Wie stond waar?" telt ze mee); de plaatsen uit de heatmaps van de API halen (een verzoek per speler per wedstrijd, en de proefperiode is voorbij).
- **Later:** de kolom `place` van #1937 is er nog niet; komt ze eerder dan de volgende run, dan vult de stap die kolom met deze volgorde.
- **Later:** voor de seizoenen voor 2025/26 zet de stap geen volgorde: de redactie heeft daar geen verslagen opgeslagen om van te leren (zie _Voor de seizoenen voor 2025/26 blijft de volgorde van het bestand_).
