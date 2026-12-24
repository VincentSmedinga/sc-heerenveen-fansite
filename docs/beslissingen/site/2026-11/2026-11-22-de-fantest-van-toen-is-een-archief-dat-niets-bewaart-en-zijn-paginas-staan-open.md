# De Fantest van toen is een archief dat niets bewaart, en zijn pagina's staan open voor iedereen

- **Datum:** 22 november 2026
- **Besluit:** `/fans/fantest` toont de quizzen van de oude Fansite per jaar, en `/fans/fantest/<jaar>-<maand>` is de pagina van één maand.
  Een bezoeker kiest bij elke vraag één antwoord, een formulier zonder JavaScript stuurt de antwoorden naar de server, en de server rekent de score uit en antwoordt met dezelfde pagina.
  Een vraag zonder antwoord geeft bij die vraag een eigen foutmelding, en de samenvatting bovenaan krijgt het focus.
  De site bewaart niets: geen antwoord, geen score, geen cookie, en geen telling van wat iemand speelde.
  Het archief heeft daarom geen account nodig en telt in geen enkele ranglijst.
  - De pagina's zijn voor iedereen gelijk en bevatten niets persoonlijks, dus ze mogen in zoekmachines en staan in de sitemap, ook elke maandpagina.
    `robots.txt` staat `/fans/fantest` toe onder het geweigerde `/fans/`, en `proxy.ts` zet er geen `noindex` op, zoals bij de andere spellen.
  - Het archief hangt aan de instelling van de Fantest (#1443): met de Fantest of de accounts uit zijn de lijst, elke maandpagina en de actie "niet gevonden", staat het menu-item er niet en staan de pagina's niet in de sitemap.
  - De score is het aantal goede antwoorden (`scoreQuiz` in `packages/shared`).
    Een maand toont de percentages per antwoord, "gemiddeld" en het aantal deelnemers van toen alleen bij minstens vijf deelnemers (`quizMinimum`), zoals de andere gegroepeerde cijfers op de site.
    Bij minder zijn de vragen nog te spelen, en de score staat dan zonder die cijfers.
  - Een maand waarvan een vraag ontbreekt, zegt dat in een melding boven de vragen, nummert de kaarten "Vraag 1 van 9" en toont de score als "6 van 9".
    De kaarten zijn genummerd van 1 tot en met het aantal dat er is, ook als de vraag die ontbreekt in het midden zit.
  - De pagina zegt in één regel dat de vragen uit het archief van de oude Fansite komen, gemaakt door de toenmalige redactie, zonder namen.
  - De knop "Opnieuw" is een gewone link naar dezelfde pagina, dus het formulier is daarna leeg: er is niets bewaard om te wissen.
- **Waarom:** de goede antwoorden staan er meteen bij, dus er valt niets te winnen, en dan is er geen reden om iets van de bezoeker te bewaren.
  Zonder account en zonder gegevens heeft het archief geen plek in de privacyverklaring nodig, en kan elke pagina voor iedereen gelijk zijn en in zoekmachines staan.
- **Alternatieven:** de scores bewaren per account (meer gegevens en geen eerlijke ranglijst); de gespeelde maanden bijhouden voor een regel op Fans of Mijn account; de antwoorden in de browser onthouden.
- **Let op:** de pagina's zijn `force-dynamic`, omdat de instelling en de vragen pas bij een verzoek bekend zijn.
  `/fans/` blijft in `robots.txt` geweigerd voor al het andere.
  #1481 en verder (een nieuwe quiz elke maand) zijn niet goedgekeurd en zitten er niet in.
- **Later:** zie _De redactie schrijft de Fantest in het beheer, en een ingevulde quiz is vergrendeld_ (25 november 2026): #1481 is gebouwd, en het archief toont alleen de quizzen van de oude Fansite.
  Zie ook _Een supporter doet de Fantest van de maand één keer_ (25 november 2026): `/fans/fantest` heet nu "Fantest", met de quiz van de maand boven het archief, en is voor een ingelogde supporter noindex en persoonlijk.
- **Later:** sinds 25 november 2026 staan ook de gesloten maanden van de redactie in de lijst en onder hetzelfde adres, met de uitslag eerst (zie _Een gesloten maand van de Fantest opent met de uitslag_).
- **Later:** zie _Fans staat op elke omgeving aan, zonder instelling per onderdeel_ (16 december 2026, #2149): het archief staat altijd open: de lijst, elke maandpagina en de actie.
  Het menu-item staat er altijd, en de pagina's staan in de sitemap.
- **Later:** de onderdelen van Fans heten nu Foarsizzing (was Prognose), Útblinker (was Uitblinker), Fankwis (was Fantest) en Fan ’e tribune (was Van de tribune); zie _De onderdelen van Fans hebben Friese namen: Foarsizzing, Útblinker, Fjouwer, Fankwis en Fan ’e tribune_ en _De adressen van de onderdelen van Fans volgen hun Friese namen_.
