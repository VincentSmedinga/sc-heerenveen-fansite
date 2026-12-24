# Een gesloten maand van de Fantest opent met de uitslag, en is daarna na te spelen

- **Datum:** 25 november 2026
- **Besluit:** zodra een maand voorbij is, in Nederlandse tijd, toont `/fans/fantest/<jaar>-<maand>` de uitslag aan iedereen (#1484).
  - Bij elke vraag staat het goede antwoord, in woorden en vet, met het deel van de deelnemers per antwoord.
    Boven de vragen staan het aantal deelnemers, het gemiddelde en hoe vaak iemand alles goed had, en eronder de slottekst.
  - Een ingelogde supporter die meedeed, ziet de eigen antwoorden, "Goed." of "Fout." en de score, ook onder vijf deelnemers.
    Een geblokkeerd account ziet wat een bezoeker ziet.
  - Wie niet meedeed, speelt de maand met de link "Speel deze quiz zelf" (`?spelen=1`), met hetzelfde formulier als het archief.
    Dat telt nergens mee en bewaart niets.
    Wie meedeed, krijgt die link niet.
  - De oude maanden blijven openen als formulier.
  - Onder vijf deelnemers is er van de cijfers alleen het aantal.
  - De site telt de cijfers uit de bewaarde antwoorden, met "alles goed" zoals die nu staat, net als de ranglijst.
    Ze komen uit één query over alle gesloten maanden en staan vijf minuten in het geheugen.
    Een opgeheven account telt anoniem mee; een geblokkeerd account niet, opgeheven of niet.
  - Bij een vraag met "alles goed" is geen antwoord gemarkeerd, en staat er dat elk antwoord als goed telt.
  - `/fans/fantest` toont boven de lijst de cijfers van de laatste gesloten maand van de redactie, met een link naar de goede antwoorden.
    Zodra zo'n maand er is, heet de lijst "Eerdere maanden" in plaats van "Fantest van toen".
    De erkenning van de toenmalige redactie noemt dan de jaren 2001 tot en met 2005.
  - De pagina van een gesloten maand staat in de sitemap en mag in zoekmachines; voor wie meedeed is ze `noindex`.
- **Waarom:** het issue wil dat een gesloten quiz voor iedereen te lezen is, zoals op de oude Fansite, en dat wie niet meedeed hem nog kan spelen.
  De uitslag eerst laten zien maakt het lezen vanzelfsprekend; spelen is een keuze.
- **Alternatieven:** de maand openen als formulier, zoals het archief (dan zijn de antwoorden pas na het spelen te lezen); de uitslag van de laatste maand met alle vragen op `/fans/fantest` zelf (een heel lange pagina); de bewaarde score optellen (dan wijkt de uitslag af van de ranglijst).
- **Let op:** het gemiddelde en de percentages verschuiven als de redactie later "alles goed" zet.
- **Later:** zie _Uitblinker en Fantest tonen hun tabellen en lijsten zoals de rest van de site_ (21 december 2026, #2273): de lijst heet ook met een maand van de redactie "Fantest van toen", niet "Eerdere maanden".
- **Later:** de onderdelen van Fans heten nu Foarsizzing (was Prognose), Útblinker (was Uitblinker), Fankwis (was Fantest) en Fan ’e tribune (was Van de tribune); zie _De onderdelen van Fans hebben Friese namen: Foarsizzing, Útblinker, Fjouwer, Fankwis en Fan ’e tribune_ en _De adressen van de onderdelen van Fans volgen hun Friese namen_.
