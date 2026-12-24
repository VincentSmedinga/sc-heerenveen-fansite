# Van de oude Fantest komen de vragen, de antwoorden en de som per maand over

- **Datum:** 22 november 2026
- **Besluit:** het exportscript van de oude site (`pnpm export:old-site`) schrijft de Fantest naar `fantest.json`: per maand het jaar, de maand, het aantal deelnemers, de gemiddelde score met één decimaal en de vragen.
  Per vraag staan de volgorde, de tekst, de vier antwoorden, het goede antwoord en het percentage bezoekers dat elk antwoord koos, in hele getallen.
  De stap `fantest` van de import zet dat in `quizzes` en `quiz_questions`, met de bron `oude-fansite` en de status `published`.
  Een tweede run verandert niets, een maand die niet meer in het bestand staat, verdwijnt, en met `FANS_FANTEST` of de accounts uit doet de stap niets.
  - Het script leest van `fantest_inz` alleen de rij met de antwoorden van elke bezoeker.
    Het leest geen naam, geen tijd en geen score, en de rij verlaat de functie niet: het bestand heeft alleen de percentages en het gemiddelde.
    Het schema is strikt, dus een veld met een naam, een adres of een tijd maakt het bestand onleesbaar, en een test weigert zo'n veld.
  - De inleiding en het slot van een maand (`txt_bef` en `txt_aft`) gaan niet mee.
  - Een vraag met een plaatje gaat niet mee: dat is een vraag met een bestand in `qst_img` of een `[image` in de tekst.
    De maand toont de andere vragen en telt hoeveel er ontbreken (`omitted`).
    Het gemiddelde is dan het gemiddelde over de vragen die er zijn.
  - Een maand zonder sleutel (`fantest.sleutel`, het goede antwoord per vraag) gaat niet mee, want zonder die letters valt er niets na te kijken: de testmaand van december 1999 en mei tot en met november 2001.
    Drie maanden die klaar stonden met lege vragen en zonder deelnemers (oktober 2003, juni 2004 en september 2005) gaan ook niet mee.
  - De tekst van de vragen staat in de oude database als latin1 in een `blob`.
    Het script leest hem als latin1, zodat een `é` een `é` blijft.
  - De som per maand staat in het bestand, ook bij minder dan vijf deelnemers, en de site beslist wat ze toont (`quizMinimum`).
- **Waarom:** de vragen zijn het werk van de oude redactie, en een bezoeker kan ze nu naspelen.
  De deelnemers waren leden met een naam en een adres, en de site neemt niets van hen over.
  De import leest alleen de bestanden, want productie kan de oude database niet bereiken.
- **Alternatieven:** ook de ranglijsten van toen tonen (vraagt namen van echte mensen); de antwoorden van elke bezoeker bewaren en de percentages op de site uitrekenen (persoonsgegevens in de repository of de database); de vragen met een plaatje toch tonen zonder plaatje (de vraag is dan vaak niet te beantwoorden).
- **Let op:** de tekst van een vraag blijft letterlijk zoals de oude redactie hem schreef, dus een vraag noemt de club soms "SC Heerenveen", terwijl onze eigen tekst "sc Heerenveen" schrijft.
  Een zin van de oude redactie is hun werk en we passen hem niet aan.
- **Let op:** het bestand heeft 42 maanden met 418 vragen, van december 2001 tot oktober 2005 zonder juli en augustus 2003.
  Twee vragen ontbreken, allebei in mei 2002.
  Na de merge draait de eigenaar op acceptatie `import.mjs --old-site`; de stap `fantest` doet de rest.
- **Later:** zie _Fans staat op elke omgeving aan, zonder instelling per onderdeel_ (16 december 2026, #2149): de stap leest de Fantest altijd.
- **Later:** de onderdelen van Fans heten nu Foarsizzing (was Prognose), Útblinker (was Uitblinker), Fankwis (was Fantest) en Fan ’e tribune (was Van de tribune); zie _De onderdelen van Fans hebben Friese namen: Foarsizzing, Útblinker, Fjouwer, Fankwis en Fan ’e tribune_ en _De adressen van de onderdelen van Fans volgen hun Friese namen_.
