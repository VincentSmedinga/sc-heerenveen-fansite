# De wedstrijdpagina is optie B, "Het veld"

- **Datum:** 7 november 2026
- **Besluit:** de pagina van een wedstrijd met een verslag volgt optie B uit het ontwerp "Wedstrijdpagina versie 4": de opstelling staat op een veld, en de ring om een speler toont zijn minuten (#850).
  De projecteigenaar koos uit drie opties: A een minuutas met banen per team (idee #853), B het veld, C een minutenbalk per speler (idee #854).
- **Waarom:** bij B zie je de opstelling meteen zoals op het veld, en de ring toont de minuten al, zodat een aparte minutenbalk niet nodig is.
- **Alternatieven:** A en C, die als ideeën bewaard zijn (#853, #854).
- **Keuzes bij het bouwen** (7 november 2026):
  - **De volgorde:** de kop met de doelpuntenmakers en de balk Wedstrijdverloop, de kaart Opstelling (het veld, de uitleg van de merken, de wissels van beide teams en "Opstelling als lijst"), de kaart Verloop, de kaart Strafschoppenserie als die er is, en de bronvermelding in de zijbalk.
    De `h1` is voor een schermlezer (visueel verborgen): de namen en de uitslag zijn wat het oog ziet.
    Elke kaart heeft een `h2`, en de teams, de helften en de wissels een `h3`.
  - **Eén onderdeel van de site** (`MatchPageView`, met `MatchPageHeader` en `MatchPageCards`) maakt de pagina uit gewone gegevens (`MatchPageData`), zodat het voorbeeld in het beheer (#851) hetzelfde onderdeel gebruikt.
    `buildMatchPage` rekent uit wat de onderdelen nodig hebben, en `matchPageDataOf` zet een bewaard verslag om in die gegevens.
  - **De volgorde van de spelers** is die van het formulier: de database bewaart de spelers in de volgorde van hun rijen, `readMatchReport` leest ze op `id`, en een test bewaart een andere volgorde dan die van de rugnummers.
    Het veld zet de eerste speler van een team als keeper en de rest rij voor rij van achter naar voren.
  - **De minuten van een speler** lopen van zijn invallen tot zijn wissel, zijn rode of geel-rode kaart of het einde van de wedstrijd (90, bij verlenging 120).
    Wie in de laatste minuut inviel, speelde minstens een minuut.
  - **Een tegenstander die niet af is** staat niet op het veld en heeft geen wissels; de zin "De opstelling van <club> hebben we niet." blijft.
    `MatchPitch` heeft daarvoor een tegenstander die je kunt weglaten, en een plek voor de wissels (`children`) tussen de uitleg van de merken en de lijst.
  - **Wat weg is:** `MatchLineup` (de lijst van een team) komt nergens meer voor, want "Opstelling als lijst" is een onderdeel van `MatchPitch`.
    De formatie staat nu naast de naam van het team boven het veld.
  - **De feiten onder de uitslag** hebben de ronde als eigen feit, naast de competitie.
- **Later:** vervangt voor de opbouw van de pagina _De pagina van een wedstrijd staat op `/wedstrijden/<seizoen>/<datum>-<club>`, en alleen voor een verslag dat klaar is en klopt_ (`MatchLineup`, de opstelling in lijsten per team).
- **Later:** zie _De opstelling als lijst staat er alleen voor een team dat niet op het veld staat_ en _De wissels staan eerder naast elkaar, met de thuisclub links_ in `designsysteem/` (30 november 2026): de kaart Opstelling heeft geen "Opstelling als lijst" meer.
  De lijst van een team dat niet op het veld staat, staat boven de wissels, en de wissels van de thuisclub staan eerst.
- **Later:** zie _De kaarten van de fans staan op elk scherm direct onder de uitslag_ en _Opstelling en Verloop staan even breed naast elkaar, zonder smalle kolom_ (30 november 2026): na de kop komen de kaarten van de fans, dan Opstelling en Verloop naast elkaar, en de bronvermelding sluit de pagina af, niet in een zijbalk.
  `MatchPageCards` is verdeeld in `MatchLineupCard` en `MatchCourseCards`.
  Het veld en de inhoud van de kaarten blijven.
- **Later:** zie _Een opstelling bewaart haar volgorde in een eigen kolom_ (4 december 2026, in `hosting-en-data/`): `readMatchReport` leest de spelers op het team, dan op `match_appearances.place` en dan op `id`.
- **Later:** zie _De pagina van een wedstrijd heeft de opstelling en het Verloop links en de gegevens en cijfers rechts_ (23 december 2026): het stadion, de toeschouwers en de scheidsrechter staan in de kaart Gegevens en niet onder de uitslag.
