# De site telt zelf geen bezoeken meer

- **Datum:** 22 december 2026
- **Besluit:** de site telt zelf geen bezoeken meer (#2368).
  De proxy zet alleen nog headers, het beheer heeft geen pagina Bezoek, en de zeven tabellen met tellers, zout en kenmerken zijn weg (migratie `0140_drop_visit_tables`).
  De privacypagina zegt dat we niet tellen.
  Tot een dienst is gekozen die de privacy van bezoekers respecteert, telt de site niets.
  Die keuze is een eigen besluit, omdat ze de regel van geen verzoeken aan derden en de privacybeloftes raakt.
- **Waarom:** de eigenaar vond de cijfers niet betrouwbaar genoeg om op te sturen, en de teller kost per bezoek 1 tot 5 schrijfopdrachten op een host met een beperkt aantal verbindingen.
  Een bezoek dat de teller oversloeg of miste (bots, een verzoek zonder taal, een bezoeker die niet gevolgd wil worden, een volle pool) maakte de cijfers bovendien een schatting.
- **Alternatieven:** de teller houden zoals hij was (kost verbindingen, en de cijfers blijven onbetrouwbaar); de teller in het geheugen laten bijhouden en in porties schrijven (uitgewerkt en laten vallen: het maakt de teller goedkoper, niet betrouwbaarder); de logbestanden van de host lezen (we hebben ze niet in handen, en ze bevatten adressen).
- **Later:** de dienst is gekozen: zie _De site telt met GoatCounter, via een eigen baken_ (22 december 2026).
  De site telt weer, maar bewaart zelf niets, en de privacypagina zegt wie wat krijgt.
