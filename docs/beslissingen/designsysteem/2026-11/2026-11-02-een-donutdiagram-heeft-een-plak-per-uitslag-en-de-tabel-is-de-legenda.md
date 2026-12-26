# Een donutdiagram heeft een plak per uitslag, en de tabel is de legenda

- **Datum:** 2 november 2026
- **Besluit:** het diagram van de kaart "Hoe vaak welke uitslag" heeft een plak per uitslag in de kleur van de uitkomst (groen, grijs, rood), zonder tekst rond de ring (#638).
  De tabellen eronder, een voor winst, een voor gelijk en een voor verlies, naast elkaar, hebben een vlakje in de kleur van elke plak en zijn voor de schermlezer de weergave van de cijfers.
  - `DonutChart` krijgt daarvoor een `tone` per plak (`positive`, `neutral` of `negative`, de `ChartTone` van de andere grafieken) en `labels={false}`, dat de tekst en de streepjes rond de ring weglaat.
    De `tone` van het diagram blijft voor de plakken die er geen hebben, en `title` mag ontbreken.
  - Plakken van één kleur lopen onderling van het zwakste tot de volle kleur, zoals nu, en het grijs van een gelijkspel begint bij 80%, zoals in `chart.css`.
    Met `ranked` gaat het diagram van goed naar slecht: het groen loopt van de sterkste kleur naar de zwakste, zodat de grootste winst en het grootste verlies allebei het sterkst zijn, en het bereik is groter, want de sterkste plakken gaan voorbij de volle kleur: tot 35% van de kleur van de tekst erdoor gemengd (`strengthsOf`).
    De kleur van de tekst is donker in licht en licht in donker, dus het contrast met het vlak wordt alleen groter; het zwakste blijft 70%, want daaronder haalt een plak geen 3:1.
    Zonder tekst is de ring een eigen, kleinere tekening (`bare` in `geometry.ts`), zodat hij de plek vult.
  - Het vlakje in de tabel is `DonutChart.Swatch`, dat dezelfde plakken en de plaats van zijn plak krijgt en daaruit dezelfde kleur en sterkte haalt (`strengthsOf`).
    Een rij van `DataTable` krijgt het als `marker` (voor de rijkop) en de uitkomst in woorden als `note` (alleen voor de schermlezer, "4–0, winst").
  - De drie tabellen staan in een `DataTable.Group`, die ze naast elkaar zet, 1,5 rem uit elkaar, zolang ze 5,5 rem breed kunnen zijn en anders onder elkaar.
    Het aantal staat als "4×" onder een kop `Keer` die alleen de schermlezer hoort (`hidden` op de kolom), want een kolomkop mag niet ontbreken.
- **Waarom:** een seizoen heeft zo'n acht tot twaalf verschillende uitslagen, en zoveel teksten passen niet rond een ring (ze schuiven tot 40 graden uit elkaar).
  De cijfers staan toch al in de tabel, en kleur is niet het enige: de tabel noemt de uitslag en de uitkomst in woorden.
  Eén functie voor de sterkte houdt het vlakje en de plak gelijk, ook als de regel voor de sterkte verandert.
- **Alternatieven:** drie plakken (winst, gelijk, verlies) met tekst rond de ring; alleen de grote plakken benoemen (een verborgen regel over wat er een naam krijgt); een eigen tabelonderdeel voor de uitslagen in plaats van `marker` en `note` op `DataTable` (een tweede tabel met dezelfde opmaak); één tabel met alle uitslagen onder elkaar (de eerste versie van deze pull request, tot de projecteigenaar drie tabellen naast elkaar vroeg); de groepen van één kleur een stukje uit de ring trekken (de ring wordt er onrustig van, dus de projecteigenaar liet het weer weg).
- **Later:** sinds 30 november 2026 staan bij Uitslagen geteld alleen zoveel tabellen naast elkaar als passen (#1777); zie _Bij Uitslagen geteld staan alleen zoveel tabellen naast elkaar als op één regel passen_.
- **Later:** sinds 30 november 2026 staan de aantallen rond de ring, tot en met 18 uitslagen (#1769).
  Zie _Een donut toont rond de ring alleen de waarden_.
- **Later:** zie _Uitslagen geteld is een balk en drie tabellen, zonder ring_ in `site/` (25 december 2026): de kaart Uitslagen geteld heeft geen ring en geen blokjes meer.
- **Later:** zie _De grijze staaf staat in licht op volle sterkte_ (26 december 2026): in licht is elke plak van een gelijkspel op volle sterkte.
- **Later:** zie _De donutgrafiek verdwijnt uit het designsysteem_ (26 december 2026, #2617): `DonutChart` bestaat niet meer.
