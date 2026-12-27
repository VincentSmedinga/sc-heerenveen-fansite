# De competitie van 2008/09 komt uit de tabel op de seizoenspagina van de club

- **Datum:** 9 november 2026
- **Besluit:** `readFootballBoxes` leest ook de tabel `Eredivisie` op `Sc Heerenveen in het seizoen 2008/09 (mannen)` van de Nederlandse Wikipedia, voor de 34 competitiewedstrijden van 2008/09 (#1002).
  De pagina staat in de vaste lijst `footballBoxPages`, en de licentie valt onder _Elke taal van Wikipedia mag, onder een geschikte CC-licentie_.
  - **De rij:** een rij is een wedstrijd, en gaat door `readMatch` zoals een blok: het stadion, de datum, thuis of uit, de tegenstander en de uitslag.
    De tabel heeft geen tijd, geen toeschouwers en geen scheidsrechter.
  - **De ronde:** de tabel heeft geen ronde, dus de wedstrijden heten `Speelronde 1` tot en met `Speelronde 34` in de volgorde van de rijen.
    Die volgorde moet de volgorde van de datums zijn; anders is het een fout.
    Een wedstrijd die later is ingehaald, krijgt daardoor het nummer van de dag waarop ze is gespeeld, zoals bij de wedstrijden van de oude fansite.
  - **De tegenstander van 15 november 2008:** die rij noemt geen uitclub.
    De lijst vult FC Utrecht in, alleen zolang de cel leeg is: het is de enige club die de tabel wel uit en niet thuis heeft, en de doelpuntenmakers van de rij speelden er.
  - **De controles:** de tabel heeft de zeven kolommen die we kennen, elke rij heeft zeven cellen en een uitslag, en het zijn 34 wedstrijden, 17 thuis en 17 uit.
    Anders schrijft de import niets.
  - **De andere tabellen** op de pagina, van de UEFA Cup en de beker, leest de import niet: die wedstrijden komen van de pagina's van #1001.
- **Waarom:** het is de enige pagina van Wikipedia met de datum van de competitiewedstrijden van 2008/09.
- **Alternatieven:** een eigen lezer naast `readFootballBoxes` (een tweede vaste lijst en een tweede weg door de import voor één pagina); de officiële speelronde erbij zoeken (staat op geen pagina met een datum); een rij zonder tegenstander als fout zien (dan komt geen van de 34 wedstrijden erin, om één lege cel); de tegenstander afleiden uit de andere rijen (meer code dan één regel in de lijst, voor één rij).
- **Later:** het programma op de pagina van de Eredivisie heeft de datums ook; sinds 27 december 2026 leest de import daar de uitslagen van de andere clubs (_De uitslagen van 2008/09 en 2009/10 komen uit het programma, alleen de uitslagen_).
