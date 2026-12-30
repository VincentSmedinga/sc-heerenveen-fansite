# "Naast" en "gestopt" staan ook in woorden

- **Datum:** 7 november 2026
- **Besluit:** in de tabel van `MatchPenaltySeries` staat bij een schot dat niet raak was "(naast)" of "(gestopt)" in kleine letters achter de speler, en elke cel begint voor een schermlezer met "Raak:", "Naast:" of "Gestopt:" (#848).
- **Waarom:** een doorgekruiste ring zegt niet wat er gebeurde, en kleur of teken is nooit het enige teken.
- **Alternatieven:** alleen het pictogram.
- **Keuzes bij het bouwen** (7 november 2026):
  - **De eigenschappen** zijn `headingLevel`, `opponent` en `rounds`.
    Een ronde heeft het schot van `ours` en van `theirs`, en een schot heeft de uitkomst `scored`, `missed` of `saved` en, als hij bekend is, de speler.
    Een team dat in een ronde niet schoot, heeft er geen: de cel zegt dan "Geen schot" voor een schermlezer.
  - **Zonder bekende speler** staat er "Speler onbekend", ook bij sc Heerenveen.
  - **De stand na elke ronde** telt alleen de schoten die raak waren.
    De rij en de tabel komen uit dezelfde som (`penaltySeriesFigures`), zodat ze niet kunnen verschillen.
  - **De tabel is smaller opgemaakt** dan andere tabellen: de cellen hebben minder ruimte aan de zijkant, zodat de namen op 320 pixels niet midden in een woord breken, en er scrollt niets zijwaarts.
  - **Het bijschrift** is onzichtbaar en zegt de eindstand: "Strafschoppenserie, stand 5–4".
    Het kopje Nr. heet voor een schermlezer "Ronde".
  - **De kaart eromheen** hoort bij de pagina: het onderdeel heeft een eigen kop en geen kaart, zoals `MatchScoreBar`.
- **Later:** sinds 5 december 2026 staat de tabel in `TableScroll` en schuift ze in haar eigen vak als ze niet past, zoals met grote tekst; op een kaart smaller dan 15rem breken de namen alleen tussen woorden (#1792).
  Zie _Met grote tekst past de pagina van een wedstrijd op een telefoon_.
  Bij gewone tekst past de tabel op 320 pixels nog, en breken de namen zoals eerst.
- **Later:** zie _Elke tabel op de publieke site heeft dezelfde ruimte opzij_ (30 december 2026): de tabel is niet meer smaller opgemaakt dan andere tabellen.
