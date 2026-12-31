# Een kolom kan pas op een smaller blok achter "Toon meer" gaan

- **Datum:** 1 december 2026
- **Besluit:** een kolom van `DataTable` kan `more: 'narrow'` of `more: 'narrowest'` hebben, naast `more: true` (#1851).
  `true` gaat achter "Toon meer" onder 25rem, `'narrow'` onder 21rem en `'narrowest'` onder 18rem.
  Een tabel die te breed is, verliest zo een kolom per keer, en niet meer dan nodig.
  - **De legenda** volgt: een item krijgt dezelfde klasse als zijn kolom (`hf-more-narrow`, `hf-more-narrowest`).
    De punt van `tableLegend(…, { fullStop: true })` staat bij elke stap achter het laatste item dat er nog is, in een eigen element per stap (`hf-table-legend-stop-1`, `-2` en `-3`).
    Zonder zulke kolommen blijft het zoals het was, met `hf-table-legend-stop-closed`.
  - **Het type** `MoreColumn` is `boolean | 'narrow' | 'narrowest'`; `TableColumn.more` en `DataTableColumn.more` hebben het.
    `DataTableTextColumn.more`, `RecordTable` en `PlayerFiguresTable` blijven `true` of niets.
  - **Een rij tussen twee periodes** (`gap`) had lege cellen die bleven staan als hun kolom achter de knop ging, en elk telde de ruimte van een kolom mee.
    Ze krijgen nu de klasse van hun kolom, ook bij `more: true`; dat maakte de tabel Per seizoen van een speler met een onderbreking al breder dan nodig.
- **Waarom:** een kaart van een telefoon is 15,9 tot 20,3rem breed, en één grens voor alle kolommen verbergt of te veel of te weinig.
  De kaart Per seizoen van een speler heeft er twee nodig: een doelman past zonder rood op 322 pixels, zonder de minuten op 250 en zonder geel op 214, en een veldspeler zonder de kolommen achter de knop op 276 en zonder minuten op 204 (gemeten op de 343 pagina's met een tabel in de kopie van acceptatie van 25 november).
  De grenzen liggen een stap boven die breedtes, zodat een ander lettertype of een iets langer getal de tabel niet weer laat schuiven.
- **Alternatieven:** kolommen met een eigen breedte (`more: '21rem'`): een container query kan geen waarde van een eigenschap lezen, dus elke breedte vraagt een regel in de CSS; één grens voor alle kolommen (op een telefoon van 360 pixels verliest een veldspeler dan de minuten terwijl ze passen); de tabel op een telefoon laten schuiven (cijfers vallen dan buiten beeld).
- **Nadeel:** een kolom met een stap heeft de knop alleen als de tabel ook een kolom met `more: true` heeft; zonder zo'n kolom is er geen `DataTable.More`, en zou de knop er al staan waar nog niets verborgen is.
- **Later:** kolommen gaan alleen op het scherm achter de knop (#2112); zie _Op papier schuift een tabel niet, en een te brede tabel wordt kleiner_.
- **Later:** sinds 23 december 2026 heeft de legenda geen punt meer, dus de punt per stap vervalt; zie _Een legenda eindigt niet op een punt_.
- **Later:** sinds 25 december 2026 geldt het genoemde nadeel niet meer: de knop staat er alleen waar een kolom verborgen is; zie _De knop "Toon meer" staat er alleen waar een kolom verborgen is_.
- **Later:** sinds 27 december 2026 is er ook `'narrower'`, onder 19,25rem; zie _Een tabel verbergt alleen kolommen waar ze niet passen_.
- **Later:** zie _Elke tabel op de publieke site heeft dezelfde ruimte opzij_ (30 december 2026): ook `PlayerFiguresTable` en `TopScorersTable` gebruiken de stappen.
- **Later:** zie _Past een tabel niet of breekt een woord verkeerd, dan verandert de opzet en niet de ruimte_ (30 december 2026): er is een stap bij, `'tiny'`, onder 16rem.
