# De regel onder de naam van een overleden speler toont de jaren, zonder leeftijd

- **Datum:** 11 november 2026
- **Besluit:** een overleden speler toont "plaats, geboortejaar–sterfjaar" onder de naam, zonder leeftijd: "Herten, 1950–2020" (#1147).
  `lifeOf` in `apps/site/src/player-page.ts` bouwt de regel, en `today` en of de speler in het lopende seizoen staat komen als argument binnen.
  Het zijn vier gevallen, in deze volgorde (het eerste heeft twee vormen):
  - **Een jaar van overlijden en een geboortejaar:** plaats, jaren en geen leeftijd.
  - **Een jaar van overlijden zonder geboortejaar** (aangevuld op verzoek van de projecteigenaar, 12 november 2026): "overleden in 2020", en met een bekende geboorteplaats "geboren in Herten, overleden in 2020".
    Nooit "Herten, overleden in 2020": dat leest als de plaats van overlijden.
    Er staat geen streepje en geen leeftijd, en een schermlezer hoort dezelfde woorden.
  - **Geen sterfdatum en een geboortejaar van meer dan honderd jaar geleden:** alleen "geboren in 1920", zonder plaats en leeftijd.
  - **Geen sterfdatum, een geboortedatum op de dag, en een rij in het lopende seizoen of een lezing van Wikidata van de laatste 60 dagen:** plaats, jaar en leeftijd, zoals eerder.
  - **Alles daarbuiten**, een oud-speler zonder recente lezing of een geboortedatum die alleen het jaar kent: plaats en jaar, zonder leeftijd.
  - **Een schermlezer** hoort "geboren in 1950, overleden in 2020".
    De zichtbare tekst met het streepje is voor een schermlezer verborgen (`aria-hidden`), en een tekst met de woorden is alleen voor hem zichtbaar.
  - **Kaal en feitelijk:** de pagina toont geen volledige sterfdatum, geen leeftijd bij overlijden en geen woorden als "in memoriam".
    Het overzicht, de selectiepagina en het zoeken tonen niets nieuws.
- **Waarom:** de leeftijd bij overlijden is een tweede getal dat een supporter niets toevoegt boven de jaren, en we tonen geen leeftijd van iemand van wie we niet weten of hij nog leeft.
  Wikidata ververst elke persoon zonder sterfdatum binnen een maand, dus 60 dagen is een lezing die nog als vers geldt.
- **Alternatieven:** een leeftijd bij overlijden tonen; de volledige datum tonen; een markering in lijsten (meer werk en meer visuele verandering).
- **Later:** vervangt de regel "alleen een speler in de selectie van dit seizoen krijgt een leeftijd" uit _De regel onder de naam is plaats, jaar en leeftijd, en de kerngetallen beginnen met seizoenen en wedstrijden_ (11 november 2026).
- **Later:** sinds 1 januari 2027 beslist een lezing van Wikidata niet meer over de leeftijd; zie _Alleen een speler in de selectie van nu heeft een leeftijd onder zijn naam_ (#3037).
