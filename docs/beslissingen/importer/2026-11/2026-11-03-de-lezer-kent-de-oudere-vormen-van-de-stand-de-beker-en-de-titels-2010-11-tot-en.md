# De lezer kent de oudere vormen van de stand, de beker en de titels (2010/11 tot en met 2019/20)

- **Datum:** 3 november 2026
- **Besluit:** de import leest de seizoenen 2010/11 tot en met 2019/20 zoals Wikipedia ze schrijft, en raadt niets (#457).
  - **De titels:** per soort pagina staat een lijst titels, en de import neemt de eerste die bestaat (`pageCandidates`).
    Voor de stand en het programma is dat eerst de titel met `(mannenvoetbal)` en dan die zonder, want de pagina's van 2012/13 tot en met 2014/15 heten `Eredivisie 2013/14`.
    Bestaat geen enkele titel, dan is dat een fout die ze allemaal noemt.
  - **De stand:** heeft de pagina geen sjabloon `Sports table`, dan leest de import de tabel (`{|`) onder de kop `Eindstand`, `Stand na 34 wedstrijden` of `Eindstand na 34 wedstrijden`.
    `Officiële eindstand` heeft geen cijfers, alleen de reden, en wordt overgeslagen.
    De kolommen volgen uit de kop (`{{afkorting|gs|…}}` of de tekst), omdat hun volgorde per seizoen verschilt.
    Punten en doelsaldo zijn de cijfers van de pagina; `checkStandings` blijft ze toetsen, en geen regel is losser geworden.
    Een kolom die ontbreekt, een positie die niet de volgende is en een getal dat geen getal is, zijn een fout.
  - **Puntenaftrek:** staat in de kolom `PA` een aftrek, dan is dat een fout met de naam van de club.
    De tabel `standings` kent geen aftrek, en de punten van de pagina zouden niet meer 3 × gewonnen + gelijk zijn.
    Dat geldt voor 2010/11 (NAC Breda), 2014/15 en 2015/16 (FC Twente): die drie seizoenen blijven een gat tot er een besluit is over de aftrek.
  - **De beker:** de score kent `n.v.`, een of twee paren tussen haakjes in elke volgorde, en `(6 – 7 pen.)`; de oudere pagina's schrijven geen `aet` en geen `penaltyscore`.
    Een `n.v.` in de score is verlenging.
    Een tijd mag een punt hebben (`20.45`).
    Een deel dat twee keer staat, een paar te veel of een stand die niet optelt, is een fout.
  - **Een ronde die verschoof:** `Speelronde 33 (was 34)` is ronde 33, het nummer waarmee ze is gespeeld (2018/19).
  - **De play-offs:** voor 2020/21 staat er geen titel voor de play-offs.
    De pagina heeft dan geen play-offs voor de Conference League, en die voor de Europa League zijn een competitie die de site niet bewaart (`competitions`).
  - **De namen van clubs:** sterren achter een naam (`FC Twente *`) verwijzen naar een voetnoot en horen er niet bij.
- **Waarom:** de competitie en de doelpunten van die tien seizoenen lazen al, maar de import stopte op de stand, de beker of de titel.
  De projecteigenaar wil zo ver terug als de pagina's toelaten, zonder dat een controle losser wordt.
  Op 3 november 2026 lazen 2012/13, 2013/14 en 2016/17 tot en met 2019/20 zo, en 2010/11, 2011/12, 2014/15 en 2015/16 blijven een gat met een reden (zie het pull request).
- **Nadeel:** een seizoen met puntenaftrek ontbreekt tot daar een besluit over is.
  Het seizoen 2011/12 blijft een gat: de wedstrijd Excelsior – AZ is in de rust gestaakt, en de pagina heeft die stand van 0 – 0 als uitslag naast de wedstrijd die daarna helemaal is gespeeld.
  `checkResults` meldt dan dat Excelsior twee keer thuis tegen AZ speelt, en die controle blijft zoals ze is.
  Het seizoen 2019/20 is afgebroken: de acht wedstrijden die niet zijn gespeeld, staan op de pagina als uitgesteld en zo staan ze ook in de database.
- **Alternatieven:** de aftrek bij de punten tellen (`3 × gewonnen + gelijk`) en de controle laten slagen.
  Dat bewaart andere punten dan Wikipedia noemt, dus een gok.
  Een eigen lezer per tijdperk (meer code voor kleine verschillen).
  De stand overslaan voor de oudere seizoenen (dan vervalt de controle op 18 clubs en op onze eigen rij).
- **Later:** de Europa League is sinds 3 november 2026 wel een competitie in `competitions`, maar alleen met de wedstrijden van 2012/13 die de Engelse Wikipedia heeft; zie _De vier Europa League-wedstrijden van 2012/13 komen van de Engelse Wikipedia_.
  De play-offs voor de Europa League op de Nederlandse pagina blijven staan zoals ze waren, tot #672 ze leest.
- **Later:** sinds 9 november 2026 heeft `Europa League` ook de wedstrijden van 2009/10, van de Engelse seizoenspagina van de club; zie _De wedstrijden van 2007/08 tot en met 2009/10 komen uit de blokken `football box`_.
- **Later:** zie _De play-offs voor de Europa League zijn een eigen competitie, naast die voor de Conference League_ (3 november 2026): de import leest ze nu, als competitie `Play-offs Europa League`, voor de seizoenen 2010/11 tot en met 2019/20.
  Voor de seizoenen voor 2020/21 staat er nu wel een titel voor de play-offs.
- **Later:** zie _Een puntenaftrek staat in een kolom van `standings`, komt uit de kolom `PA` en telt mee in `checkStandings`_ (3 november 2026).
  Een aftrek in de kolom `PA` is geen fout meer, en 2010/11, 2014/15 en 2015/16 zijn geen gat meer door de aftrek.
- **Later:** zie _Een gestaakte wedstrijd die onder een inhaalronde wordt afgemaakt, is één wedstrijd_ (3 november 2026): 2011/12 is geen gat meer.
  De zin onder **Waarom** over 2011/12 en de zin onder **Nadeel** hierboven gelden niet meer: de wedstrijd Excelsior – AZ is in de rust gestaakt en later alleen in de tweede helft afgemaakt, niet helemaal opnieuw gespeeld.
  `checkResults` is niet veranderd.
- **Later:** zie _Een wedstrijd die nooit meer wordt gespeeld heeft een eigen status, `cancelled`, en de importer bepaalt dat per seizoen dat voorbij is_ (3 november 2026): de acht wedstrijden van 2019/20 die niet zijn gespeeld, staan nu als geannuleerd in de database en niet als uitgesteld.
- **Later:** sinds 18 november 2026 leest de lezer van de oudere tabel ook `Eindstand 1998-1999` (met het seizoen in de kop) en een doelsaldo met een gedachtestreepje (`–18`); zie _De eindstand van 1990/91 tot en met 2009/10 komt van de Nederlandse Wikipedia, per seizoen uit een lijst_.
