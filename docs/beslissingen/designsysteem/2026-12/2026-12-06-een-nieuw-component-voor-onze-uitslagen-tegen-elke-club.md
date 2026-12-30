# Een nieuw component voor onze uitslagen tegen elke club

- **Datum:** 6 december 2026
- **Besluit:** `StandoutResultsTable` toont een ranglijst met onze uitslag thuis en uit tegen elke club, met `PlaceCell`, `TableColumnHead`, `tableLegend` en de look van onze rij uit `StandingsTable` (#1963).
  Een opvallende uitslag krijgt een ring van 2 pixels aan de binnenkant en een rondje met "!", en een schermlezer hoort ", opvallend".
  Welke uitslag opvallend is, beslist de site.
  Is het blok van de tabel van binnen smaller dan 15em, dan loopt een rij over twee regels: de plek en de club, en daaronder de twee uitslagen.
  De delen van de tabel krijgen dan een andere `display`, dus ze dragen hun rol (`table`, `rowgroup`, `row`, `columnheader`, `rowheader` en `cell`) ook in de code, zodat een schermlezer een tabel blijft horen.
  Een naam breekt tussen woorden, en binnen een woord alleen als laatste uitweg.
  Zo doen `RoundResults` en een rijkop met alleen tekst in andere tabellen dat ook (_Een naam in een tabel breekt ook zonder knop alleen bij een spatie of streepje_).
  De tabel staat in `TableScroll`, voor het geval ze toch breder is dan haar plek.
  In geforceerde kleuren krijgt het blokje een rand in `CanvasText`, is de ring een rand van 3 pixels en is het rondje `CanvasText` met het "!" in `Canvas`.
- **Waarom:** `StandingsTable` heeft punten en doelsaldo en geen uitslagen, en een tweede rol zou dat component te ingewikkeld maken.
  De grens van 15em is dezelfde als die van `RoundResults`.
  Sommige browsers laten de tabelbetekenis vallen als een tabel een andere `display` krijgt; bij `InputTable` kon dat, omdat elk veld een eigen label heeft, maar een uitslag zegt zonder zijn kolom niet of hij thuis of uit was.
  Een schaduw en een achtergrond verdwijnen in geforceerde kleuren, een rand niet.
  Met de tekst van de browser op 200 procent maakt de kaart geen pagina breder, gemeten op 320, 360 en 390 pixels, met de verzonnen gegevens.
  Op 390 pixels breekt geen naam binnen een woord.
  Op 320 en 360 pixels gebeurt dat bij een lang woord, zoals "Heerenveen": dat is dan bijna zo breed als de regel.
  Bij gewone tekst passen de vier kolommen op 320 pixels.
- **Alternatieven:** `StandingsTable` uitbreiden met een kolom thuis en uit; op een smalle kaart de vier kolommen houden en de tabel laten schuiven met `TableScroll`; op een smalle kaart de tabelbetekenis laten vallen, zoals `InputTable`; een naam alleen tussen woorden laten breken en de tabel laten schuiven, zoals de strafschoppenserie (dan staan de uitslagen op 320 pixels met tekst op 200 procent buiten beeld, 57 pixels voorbij de kaart).
- **Later:** zie _Elke tabel op de publieke site heeft dezelfde ruimte opzij_ (30 december 2026): een rij loopt al over twee regels onder 17em.
