# Een tabel die niet past verbergt een kolom en wordt niet krapper

- **Datum:** 30 november 2026
- **Besluit:** past een tabel niet, dan gaat een kolom achter "Toon meer" (#1782).
  Na die knop, of zonder JavaScript, schuift de volle tabel binnen zijn eigen vlak.
- **Waarom:** de bezoeker kiest zelf voor alle kolommen, en de pagina blijft staan.
- **Alternatieven:** minder ruimte of kleinere letters; de volle tabel buiten de kaart laten steken, zoals nu soms gebeurt.
- **Keuzes bij het bouwen:**
  - Elke tabel van `DataTable`, `RecordTable`, `StandingsTable`, `TopScorersTable` en `PlayerFiguresTable` staat in `TableScroll`, behalve de tabellen van een `DataTable.Group`, die passen.
    `InputTable` en `MatchPenaltySeries` niet: de eerste wordt op een smal scherm een lijst van velden, en in de tweede breken de namen af.
    Het vlak is een groep met het bijschrift als naam, en kan de focus krijgen.
    Met JavaScript meet een `ResizeObserver` of er iets te schuiven is; past de tabel, dan vervallen de naam en de focus.
    Een `region` was het alternatief; dan staat elke tabel als oriëntatiepunt in de lijst van de schermlezer.
  - `DataTable.More` verbergt zijn kolommen onder 25rem in plaats van 24rem: de toeschouwers tegen een club kunnen met alle kolommen 387 pixels nodig hebben.
  - Een cel mag met `wraps` bij zijn spaties afbreken, zoals "(Eerste divisie)", en een deel van een rijkop met `hf-data-table-whole` breekt nooit, zoals een seizoen.
- **Later:** sinds 30 november 2026 is "(Eerste divisie)" een voetnoot en is `wraps` vervallen (#1766); zie _Uitleg bij een rij is een voetnoot met een sterretje_.
- **Later:** sinds 1 december 2026 houdt `DataTable` een seizoen in een tekst zelf heel (#1821); zie _Een tabel houdt een seizoen zelf heel_.
- **Later:** sinds 1 december 2026 schuift het vlak om een tabel alleen opzij, nooit omhoog of omlaag (#1843); zie _Het vlak om een tabel schuift alleen opzij_.
- **Later:** sinds 1 december 2026 kan een kolom pas achter "Toon meer" gaan waar het blok nog smaller is dan 25rem (#1851); zie _Een kolom kan pas op een smaller blok achter "Toon meer" gaan_.
- **Later:** sinds 5 december 2026 staat ook de tabel van `MatchPenaltySeries` in `TableScroll` (#1792); zie _Met grote tekst past de pagina van een wedstrijd op een telefoon_.
- **Later:** sinds 13 december 2026 kan een ranglijst die al haar kolommen nodig heeft, plaats en naam in beeld houden terwijl de cijfers schuiven (#2043); zie _Een ranglijst kan plaats en naam vastzetten terwijl de cijfers schuiven_.
- **Later:** op papier verbergt `DataTable.More` geen kolommen (#2112); zie _Op papier schuift een tabel niet, en een te brede tabel wordt kleiner_.
- **Later:** sinds 21 december 2026 kan een tabel met veel kolommen ze op een telefoon in groepen tonen (#2306); zie _Een tabel met veel kolommen toont op een telefoon één groep tegelijk_.
  Een aanvulling op dit besluit, geen omkering.
