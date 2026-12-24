# De ronde is de kop boven de wedstrijd, en de versie van een pagina is de `Last-Modified`

- **Datum:** 25 oktober 2026
- **Besluit:** de speelronde van een wedstrijd is de kop boven het sjabloon op de pagina: `Speelronde 12` in de competitie, `Eerste ronde` in de beker.
  Zo hoeft een nieuw bekerseizoen geen code, en een wedstrijd is uniek per seizoen, competitie en ronde.
  `wikipedia_pages.version` bewaart de `Last-Modified` die Wikipedia bij de pagina stuurt.
- **Waarom:** de ruwe tekst van een pagina (`?action=raw`) komt zonder versienummer, en de API met het nummer is voor ons gesloten door `robots.txt`.
  De `Last-Modified` is het tijdstip van de versie die we lazen, en samen met de titel en het leestijdstip kan een bezoeker de geschiedenis van de pagina bekijken.
- **Alternatieven:** de rondes van de beker per seizoen met de hand benoemen (code om bij te houden).
  Een tweede verzoek om het versienummer uit de HTML te halen (ongeveer tien keer zo veel gegevens).
- **Later:** zie _De bronvermelding staat in een doorzichtige kaart, zonder link naar de geschiedenis_.
  De bronvermelding linkt niet meer naar de geschiedenis van de pagina; de bezoeker bereikt haar vanaf het artikel zelf.
- **Later:** zie _De rondes van de beker hebben één schrijfwijze, in woorden en in het enkelvoud_: de kop `3e ronde` of `Achtste finales` wordt `Derde ronde` of `Achtste finale`.
