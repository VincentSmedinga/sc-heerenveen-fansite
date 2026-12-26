# Een kop in `DataTable.Group` loopt over de verborgen kolom, en breekt pas af als het niet past

- **Datum:** 30 november 2026
- **Besluit:** staat naast de eerste kolom van een tabel in `DataTable.Group` een verborgen kop, dan mag de zichtbare tekst van de eerste kop er hoogstens drie keer de maat `--hf-space-m` overheen lopen, gewoonlijk 3 rem (#1762).
  De kolommen blijven zo breed als hun cellen.
  Past de tekst dan nog niet, dan breekt hij af.
- **Waarom:** de koppen van _Uitslagen geteld_ ("Verlies 414×") braken op een telefoon af, want de kolom met de uitslagen is smaller dan de kop.
  Zo staan ze van 320 tot 1300 pixels op één regel, en blijven drie tabellen naast elkaar staan.
  Met meer ruimte tussen de letters (WCAG 1.4.12) breekt de kop af en valt hij niet over de tabel ernaast.
- **Alternatieven:** de kop nooit laten afbreken (met meer letterruimte valt hij bij 362 tot 378 pixels over de buurtabel en schuift de pagina opzij); bredere kolommen (dan passen er op een telefoon maar twee naast elkaar); de kop over beide kolommen met `colSpan` (dan vervalt de kop "Keer" voor de schermlezer, en bij 390 pixels breekt de tekst nog af); kleinere letters in deze koppen.
- **Later:** sinds 30 november 2026 staan bij Uitslagen geteld alleen zoveel tabellen naast elkaar als passen (#1777); zie _Bij Uitslagen geteld staan alleen zoveel tabellen naast elkaar als op één regel passen_.
- **Later:** zie _Uitslagen geteld is een balk en drie tabellen, zonder ring_ in `site/` (25 december 2026): de koppen van Uitslagen geteld zijn "Winst" en "keer", zonder aantal en zonder verborgen kolom.
