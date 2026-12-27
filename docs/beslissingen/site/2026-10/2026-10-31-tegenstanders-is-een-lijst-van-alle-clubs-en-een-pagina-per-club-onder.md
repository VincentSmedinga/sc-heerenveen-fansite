# Tegenstanders is een lijst van alle clubs en een pagina per club, onder Statistieken

- **Datum:** 31 oktober 2026
- **Besluit:** onder Statistieken komen de lijst `/statistieken/tegenstanders` en een pagina per club, `/statistieken/tegenstanders/<club>`, met de onderlinge resultaten over alle seizoenen die we hebben (#415).
  - **De lijst** heeft elke club die in de gegevens staat, zonder minimum aantal wedstrijden, van A tot Z.
    De kolommen zijn Club, Gespeeld, Gewonnen, Gelijk, Verloren en Doelpunten (voor–tegen).
    De vijf cijferkolommen hebben een afkorting (G, W, GL, V, D) met het hele woord voor een schermlezer, en een regel onder de tabel legt ze uit, zodat de tabel op een telefoon past.
    Elke clubnaam is een link; de tabel heeft geen knop om te sorteren en geen paginering.
    Een club met alleen wedstrijden die nog niet zijn gespeeld, staat erin met nullen.
  - **De pagina van een club** heeft de naam als h1, met "Eerder: …" eronder als Wikipedia de club onder andere namen schrijft.
    De kaart "Onze uitslagen tegen …" heeft een tabel met Totaal, Thuis en Uit en de rijen gespeeld, gewonnen, gelijk, verloren, doelpunten voor en doelpunten tegen, zonder punten, omdat de beker er geen geeft.
    Eronder staan de grootste overwinning en de grootste nederlaag, als regels zoals op de kaart Uitersten; bij twee even grote wint de latere, zoals daar.
    De kaart heeft de afbeeldingsknop, en de naam van de club staat in de kop, zodat de afbeelding zegt waarover hij gaat.
    De kaart Wedstrijden toont elke gespeelde wedstrijd, de nieuwste eerst, als korte regel (`ShortMatch`) met het seizoen en de competitie erboven.
    De regel noemt de club zoals Wikipedia hem in die wedstrijd schreef, dus een oude naam is zichtbaar.
    Een wedstrijd die nog niet is gespeeld, staat er niet in.
  - **De zin over het aantal** houdt de vorm van de andere kaarten, "Gebaseerd op alle 12 gespeelde wedstrijden", en krijgt "sinds 2010/11" erachter: het eerste seizoen waarvan we wedstrijden hebben, ook als de eerste wedstrijd tegen deze club later was.
    Bij de keuze Eredivisie staat er "in de Eredivisie" bij.
    De vorm van die zin is onderdeel van #494 en verandert hier niet.
  - **De schakelaar van #406** werkt op beide pagina's, met `?competitie=eredivisie` in elke link, en staat er alleen als er een gespeelde bekerwedstrijd is (bij de club: tegen die club).
    Een club die we alleen in de beker troffen, staat bij Eredivisie niet in de lijst, en zijn pagina zegt "In de Eredivisie hebben we nog niet tegen deze club gespeeld."
    Een andere waarde, een lege waarde en een waarde die twee keer staat, geven "niet gevonden", en een slug die geen club heeft ook.
    **Later:** zie _De bron staat bij de wedstrijden, per bron_ (8 november 2026): de schakelaar van een seizoen staat er ook alleen als dat seizoen een wedstrijd van de Eredivisie heeft.
    De pagina's hebben geen seizoenskiezer, want ze tellen alle seizoenen.
  - **De balk van Statistieken** heeft Tegenstanders naast Spelers.
    Op de lijst en op elke clubpagina is Tegenstanders de huidige subpagina (`aria-current="page"`), en Statistieken is het huidige onderdeel van het menu.
  - **De bezoekteller en de sitemap:** de lijst staat in `pages.ts`, dus in de sitemap en de teller.
    Elke clubpagina staat in de sitemap, uit de database zoals de artikelen, en telt mee onder zijn eigen adres, nadat de database heeft bevestigd dat de club bestaat, zoals bij een artikel.
    Een verzonnen adres is dus geen rij in de tellers.
  - **De bron:** onderaan staat de volledige bronvermelding van Wikipedia met een link naar de pagina's van alle seizoenen die in de cijfers zitten (op de lijst alle seizoenen, bij een club de seizoenen waarin we hem troffen), met de licentie CC BY-SA 4.0.
    Daarvoor is er een query, `listAllWikipediaPages`, die de pagina's van alle seizoenen in één keer geeft.
- **Waarom:** een supporter wil weten hoe vaak we van een club wonnen, en de clubs hebben sinds #496 een adres dat blijft werken.
  Een lijst van alle clubs zonder minimum laat zien wat we hebben; de pagina's vullen zich vanzelf als #414 oudere seizoenen importeert.
  De afkortingen houden de tabel op een telefoon smal, en de zin "sinds …" laat zien hoe ver de cijfers teruggaan.
  Een bron die alle seizoenen noemt, is de eerlijke vermelding voor cijfers die uit al die pagina's komen.
- **Hoe:** de cijfers van de lijst komen uit `listClubRecords` en die van een club uit `listClubMatches`, via `src/opponents.ts`.
  Daar staan ook de optelling van een lijst wedstrijden (`tallyOf`, `summaryOf`) en de gecachete lezingen.
  De lijst heeft twee sleutels in de cache, alle wedstrijden en de Eredivisie, en de wedstrijden van een club staan per slug in de cache, pas nadat de slug is gecontroleerd tegen de bekende clubs, want een bezoeker kan elk adres verzinnen.
  Een test laat zien dat Totaal gelijk is aan Thuis plus Uit en dat gewonnen, gelijk en verloren samen het aantal gespeelde wedstrijden zijn, voor alle wedstrijden en voor de Eredivisie, en een e2e-test dat de cijfers van een club in de lijst die van zijn pagina zijn.
  `DataTable` kreeg `href` op een rij, zodat de rijkop een link is.
  `CompetitionSwitch` kreeg een zusje, `CompetitionLinks`, voor een pagina die zelf weet of er iets te kiezen valt.
- **Nadeel:** de bronvermelding wordt lang zodra #414 de oudere seizoenen importeert, want elk seizoen heeft tot drie pagina's.
  Een cel als "7–5" leest een schermlezer als twee getallen zonder het woord "tegen"; de kolomkop zegt "doelpunten" en de regel onder de tabel "voor–tegen".
  De lijst heeft clubs met nullen zolang we alleen een wedstrijd uit de toekomst tegen ze hebben.
- **Alternatieven:** alleen clubs met een minimum aantal wedstrijden (de projecteigenaar koos er geen); hele woorden als kolomkop (past niet op een telefoon); de lijst sorteerbaar of met paginering (te veel voor een lijst van enkele tientallen clubs); een kaart met tegenstanders op de pagina Statistieken (de pagina is al vol); de bronvermelding in korte vorm, "Bron: Wikipedia" (zegt niet uit welke pagina's de cijfers komen); in de cache een sleutel per verzonnen slug (laat het geheugen volgroeien).
- **Later:** zie _Een tabel sorteert op een kolom met knoppen in de koppen, die er alleen met JavaScript zijn_ (31 oktober 2026): de lijst sorteert sindsdien met JavaScript op elke kolom en heeft bij de keuze Eredivisie de kolom Punten.
  De tabel van de server blijft van A tot Z, zonder knoppen.
- **Later:** zie _De pagina van een club toont de namen van zijn stadion en heeft een zijkolom_ (1 november 2026): de pagina van een club heeft sindsdien een hoofdkolom en een zijkolom.
  Wedstrijden staat in de hoofdkolom en is wit, Onze uitslagen staat in de zijkolom en is zacht (niet meer warm), en de kaart Stadion(s) en de bronvermelding staan daaronder.
  De volgorde van de kaarten en hun vlakken zijn dus niet meer die van hier.
- **Later:** zie _De pagina van een tegenstander toont de uitslagen als donutgrafiek per score_ (4 november 2026): de zijkolom van de pagina van een club heeft sindsdien ook de kaart "Hoe vaak welke uitslag", direct onder "Onze uitslagen tegen …".
- **Later:** zie _De tabel in "Onze uitslagen tegen …" heeft Thuis en Uit als rijen met Totaal eronder, zoals de kaart Stand_ (2 november 2026): de tabel op de kaart heeft Thuis, Uit en Totaal als rijen en G, W, L, V, P en D als kolommen, met de woorden onder de tabel, en niet meer de zes onderdelen als rijen.
  De rest van de kaart blijft.
- **Later:** zie _Alle tabellen gebruiken één stel afkortingen voor hun kolommen_.
  De kolommen zijn nu G, W, G, V, D en (bij de Eredivisie) P, met de woorden winst en verlies in plaats van gewonnen en verloren, en G gelijk in plaats van GL.
- **Later:** zie _De kaart Wedstrijden op de pagina van een club heeft een rij met de laatste vijf uitslagen_ (2 november 2026): de kaart Wedstrijden heeft sindsdien direct onder de kop de rij Laatste wedstrijden, bij ten minste vijf gespeelde wedstrijden in de gekozen competitie.
  De lijst eronder blijft.
- **Later:** zie _De pagina van een club toont ook de wedstrijden die nog komen, bovenaan de kaart Wedstrijden_ (3 november 2026): een wedstrijd die nog niet is gespeeld staat er sindsdien wel in, als `Match` bovenaan in dezelfde lijst, vóór de gespeelde wedstrijden.
  De lijst en de samenvatting tellen nog steeds alleen gespeelde wedstrijden.
- **Later:** zie _`Match` is voor een volledige lijst, `ShortMatch` voor een selectie_ (4 november 2026): de kaart Wedstrijden toont sindsdien elke wedstrijd als `Match`, met de competitie en de ronde in de regel en het jaar bij de dag, en niet meer als korte regel (`ShortMatch`) met het seizoen en de competitie erboven.
- **Later:** zie _Tegenstanders heeft een zijkolom met de kaart Gemiddeld resultaat, en "Alle tegenstanders" is wit_ (4 november 2026): de lijst heeft een zijkolom met de top 10 en de bronvermelding, en is wit.
- **Later:** zie _"Eerder" toont alleen echte naamswijzigingen_ en _De wedstrijdlijsten tonen de naam van het seizoen, de kop de naam van nu_ (4 november 2026): de regel "Eerder: …" onder de kop komt sindsdien uit de lijst van de redactie in plaats van uit de schrijfwijzen van Wikipedia, en de wedstrijden noemen de club met de naam van het seizoen als de club een lijst heeft.
  Een club zonder lijst heeft geen regel, en toont de schrijfwijze van Wikipedia in zijn wedstrijden zoals voorheen.
- **Later:** zie _Het hoofdmenu heeft vier onderdelen: Nieuws, Wedstrijden, Spelers en Forum_ (6 november 2026): Tegenstanders en de cijfers van het seizoen komen onder Wedstrijden (#770 en #771).
  Tot dan staat Tegenstanders nog in de balk van Statistieken, die geen Spelers meer heeft.
- **Later:** zie _Tegenstanders hoort bij Wedstrijden_ (6 november 2026): de lijst en de pagina's van de clubs staan sinds #770 op `/tegenstanders` en `/tegenstanders/<club>`, in de balk onder Wedstrijden.
  De oude adressen onder `/statistieken` bestaan niet meer, zonder omleiding.
- **Later:** zie _De competitie heet naar de wedstrijden die we tellen_ (30 november 2026) in `redactie/`: bij die keuze noemen de teksten de competitie naar de wedstrijden die ze tellen, dus ook "de Eerste divisie" of "de competitie".
- **Later:** sinds 22 december 2026 telt de site niet meer zelf (zie _De site telt zelf geen bezoeken meer_ in `redactie/`): de regel over de bezoekteller vervalt.
- **Later:** zie _Een club met alleen onbekende uitslagen zegt dat we tegen haar speelden_ (26 december 2026, #2667).
- **Later:** zie _Records van wedstrijden tonen de korte wedstrijdregel_ (27 december 2026): de grootste zege en nederlaag staan nu als korte wedstrijdregel.
