# De lijst met tegenstanders sorteert op het doelsaldo en heeft altijd een kolom Punten

- **Datum:** 2 november 2026
- **Besluit:** de lijst op `/statistieken/tegenstanders` heeft de kolommen Club, G, W, G, V, P en D, bij Alle wedstrijden en bij Eredivisie (#640).
  - **D is het doelsaldo.**
    De cel toont het saldo met een teken (`+18`, `−2`, `0`) en de kolom sorteert op het getal.
    De eerste klik zet het hoogste saldo bovenaan.
    De kolom met "voor–tegen" en de sortering op de doelpunten voor zijn vervallen; de uitslagen staan nog op de pagina van de club.
  - **P telt alle wedstrijden die de lijst telt.**
    Bij Alle wedstrijden telt de beker mee: 3 punten per winst en 1 per gelijkspel, ook als een gelijkspel in de beker daarna werd beslist.
    `pointsOf` rekent het uit, op één plek.
    **Later:** zie _Een wedstrijd die we op strafschoppen winnen, telt overal als winst_ (7 november 2026) in `site/`: een wedstrijd die we op strafschoppen winnen is een winst en geeft 3 punten, en een die we zo verliezen geeft er 0.
  - **De regel onder de tabel** zegt "P punten (3 per winst, 1 per gelijkspel)", omdat dit geen stand is en P hier iets anders kan lijken.
    **Later:** zie _Een kaart over één seizoen telt de punten zoals dat seizoen ze telde_ in `site/` (1 december 2026): telt de lijst een seizoen tot en met 1994/95, dan zegt de regel over de gegevens "Winst telt hier 3 punten, ook tot en met 1994/95.".
  - **De rijen Punten** op de pagina van een club (#406) blijven zoals ze zijn.
- **Waarom:** de projecteigenaar zoekt de club waartegen we het best deden, en daarvoor zijn de punten en het saldo de maat.
  Sorteren op de doelpunten voor zette Sparta bovenaan, een club waartegen we veel scoorden en veel kregen.
  Zonder de beker mist de helft van de wedstrijden bij Alle wedstrijden.
  Een kolom die D heet en op het saldo sorteert, zou liegen, want een schermlezer hoort "doelpunten".
- **Nadeel:** de lijst toont niet meer hoeveel doelpunten we maakten en kregen tegen een club.
- **Alternatieven:** P alleen bij Eredivisie (de enige maat voor "best" verdwijnt bij de standaardkeuze); D met "voor–tegen" laten staan en op het saldo sorteren (de kop liegt); een kolom voor de doelpunten én een voor het saldo (acht kolommen passen niet op 320 pixels); sorteren op de doelpunten voor houden.
- **Later:** zie _Een tabel sorteert op een kolom met knoppen in de koppen, die er alleen met JavaScript zijn_ (31 oktober 2026): de beslissingen "Doelpunten sorteert op de doelpunten voor" en "Bij Alle wedstrijden is er geen kolom Punten" gelden niet meer.
- **Later:** zie _De kolom Punten van Alle tegenstanders sorteert in dezelfde volgorde_ in `site/` (1 december 2026): clubs met evenveel punten staan niet meer van A tot Z als je op P sorteert.
