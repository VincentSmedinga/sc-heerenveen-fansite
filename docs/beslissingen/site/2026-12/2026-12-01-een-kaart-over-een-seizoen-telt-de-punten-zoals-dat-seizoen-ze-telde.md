# Een kaart over één seizoen telt de punten zoals dat seizoen ze telde

- **Datum:** 1 december 2026
- **Besluit:** een kaart over één seizoen tot en met 1994/95 telt 2 punten voor winst en 1 voor gelijk, en een kaart over meer seizoenen telt overal 3 punten voor winst (#1833).
  - Elke kaart zegt hoe ze telt: "2 voor winst en 1 voor gelijk" op zo'n seizoen.
  - Een kaart over meer seizoenen die zo'n seizoen meetelt, zegt "ook tot en met 1994/95".
  - De stand toont de punten zoals ze waren, ook per seizoen in de tooltip van Seizoen voor seizoen.
- **Waarom:** op de pagina van een seizoen moeten de kaarten kloppen met de stand.
  Over 1993/94 zei het kerngetal 28 punten en telde Verloop van het seizoen er 37, op de kopie van acceptatie van 25 november 2026.
  Over meer seizoenen zijn cijfers alleen te vergelijken met één manier van tellen.
- **Alternatieven:** alleen de pagina Seizoen aanpassen (Resultaten spreekt de stand dan nog tegen); overal 3 punten met uitleg (de pagina van een seizoen toont dan twee totalen); ook over meer seizoenen per seizoen tellen (een gemiddelde zegt dan niets meer).
- **Keuzes bij het bouwen:**
  - **Eén regel:** `pointsPerWinIn` staat in `@fansite/db/season`, voor de importer en de site.
    `apps/site/src/points.ts` zegt hoe een kaart telt en wat ze daarover zegt.
  - **Waar de zin staat:** bij het kerngetal in de regel eronder, en bij een tabel met punten in een eigen regel eronder, "Punten: …".
    Alle tegenstanders zet "Winst telt hier 3 punten, ook tot en met 1994/95." in de regel over de gegevens, en Resultaten sinds achter de sleutel van de grafiek.
  - **Niet in de legenda:** een item van een legenda breekt niet af, dus met de zin erin schoof Tegenstanders op een telefoon zijwaarts.
    Het item laten afbreken was het alternatief; dan verandert elke legenda van het designsysteem.
    **Later:** sinds 5 december 2026 breekt een item dat niet op de regel past wel af; zie _Met grote tekst breken legenda's en Op deze dag eerst af, en keuzes die niet naast elkaar passen staan onder elkaar_ in `designsysteem/`.
    De zin blijft buiten de legenda.
  - **Alleen wat de kaart telt:** een kaart zegt het alleen als een getelde wedstrijd van zo'n seizoen is.
    Bij de keuze Europa staat de zin er dus niet.
    `listClubRecords` geeft daarvoor per club het oudste getelde seizoen (`firstPlayedSeason`).
    Het eerste seizoen dat we hebben gebruiken was het alternatief; dan stond de zin ook bij Europa en de play-offs.
- **Later:** zie _Een seizoen met 2 punten voor winst zegt onder het kerngetal wat het met 3 punten zou zijn_ (5 december 2026).
  Onder het kerngetal Punten van Seizoen staat niet meer "2 voor winst en 1 voor gelijk", maar het totaal met 3 punten voor winst.
  De rest blijft gelden: het kerngetal, de regels onder tabellen en Resultaten tellen zoals hier staat.
- **Later:** zie _De regel onder aan een kaart is `Card.Note`_ (30 december 2026) in `designsysteem/`.
  "Punten: …" staat niet meer in een eigen regel, maar in de regel onder aan de kaart.
