# Alle tabellen gebruiken één stel afkortingen voor hun kolommen

- **Datum:** 2 november 2026
- **Besluit:** de kolommen van alle tabellen hebben één stel afkortingen, met één letter per kolom, in één lijst in het designsysteem (`tableColumns`).
  - **De letters:** G gespeeld, W winst, G gelijk, V verlies, P punten, D doelpunten en S doelsaldo.
    A (assists) is gereserveerd voor de tabellen van de spelers (#493).
    GL, L, DV, DT en DS komen niet meer voor.
  - **De twee G's:** alleen G heeft twee woorden.
    G gespeeld staat vooraan van de cijferkolommen en G gelijk direct na W, dus de twee staan nooit naast elkaar.
    Een schermlezer hoort altijd het hele woord, een sorteerknop heet "G gespeeld" of "G gelijk", en de regel onder de tabel zegt wat elke letter is.
  - **Het doelsaldo is S**, van saldo, want D is al doelpunten en V is verlies.
    De waarden houden hun teken (+6, −2).
  - **De woorden zijn winst, gelijk en verlies**, overal.
    Dat zijn de woorden van `MarkRow` en `FormChart`, die W, G en V houden.
    De lijst van tegenstanders en `RecordTable` stappen over van gewonnen en verloren.
  - **De doelpunten** blijven in één kolom, D, met de score "voor–tegen" in de cel.
  - **De regel onder de tabel** noemt alleen de letters die de tabel heeft, in de volgorde van de kolommen.
    `tableLegend` schrijft hem uit de lijst.
  - **Eén plek:** `StandingsTable`, `TopScorersTable`, `RecordTable`, `DataTable` in de lijst van tegenstanders en de tabellen over het verloop van de wedstrijden nemen hun letters en woorden uit `tableColumns`.
    Een test legt de lijst vast en faalt als een letter twee woorden krijgt, met G als enige uitzondering.
    Wie een kolom toevoegt, neemt de letter uit de lijst, of kiest een letter die nog vrij is en voegt die toe.
- **Waarom:** dezelfde letter betekende niet overal hetzelfde.
  G was "gespeeld" in de stand en "gelijk" in de uitslagen, GL en L waren allebei "gelijk", en D was doelsaldo op de pagina van een club en doelpunten in de lijst van tegenstanders en bij de topscorers.
  De projecteigenaar wil één letter per kolom en koos ervoor om twee G's te accepteren in plaats van een teken of een tweede letter.
  W, G en V zijn ook de tekens van de uitslagen, dus een tabel en een rij uitslagen gebruiken dezelfde letters voor winst, gelijk en verlies.
  Eén lijst houdt de tabellen gelijk, ook de tabellen die er nog komen.
- **Nadeel:** G heeft twee betekenissen.
  Alleen de volgorde van de kolommen en de regel onder de tabel maken het verschil voor wie ziet.
- **Gevolg:** de kolommen worden smaller, want alle koppen zijn één letter (#630 bouwt daarop).
- **Alternatieven:** "=" voor gelijk (uniek en eenletterig, maar de uitslagen krijgen dan een ander teken dan de supporter kent); "Wed" voor gespeeld (de gewone kop in Nederlandse tabellen, maar drie letters en een bredere kolom); een bal als pictogram voor gespeeld (een nieuw pictogram dat moeilijker te lezen is); GL of L voor gelijk (twee letters, of een letter die van niets komt); een lege kop (niet toegankelijk); "±" of "+/−" voor het doelsaldo (geen letter, of drie tekens breed); gewonnen en verloren als woorden (dan moeten de uitslagen en het verloop mee).
- **Later:** zie _In de tabellen met de uitslagen van de club is het doelsaldo D, en staat P vóór D_ (2 november 2026).
  Het doelsaldo is D en niet S, dus D heeft twee woorden, doelpunten en doelsaldo, net als G; de test legt G en D vast als de enige uitzonderingen.
  DV, DT en DS komen alleen als een tabel de doelpunten voor, tegen en het saldo tegelijk toont, en geen tabel doet dat nu.
  De rest blijft: één lijst, `tableLegend`, de woorden winst, gelijk en verlies.
- **Later:** zie _`TopScorersTable` heeft de kolom D/W, en `tableColumns` heeft één afkorting van twee letters_ (7 november 2026): `D/W` is de uitzondering op één letter per kolom, en de test legt G, D en P vast als de letters met twee woorden.
- **Later:** zie _De tabel Per seizoen heeft kolommen naar de linie van de speler_ in `site/` (11 november 2026): `tableColumns` heeft ook N nul en T tegendoelpunten, voor de tabel van een doelman.
  Het blijft één letter per kolom, en N en T waren vrij.
- **Later:** zie _De kolommen van de tabellen hebben een pictogram in plaats van een letter_ (17 november 2026): `tableColumns` heeft pictogrammen en geen letters meer, en de regel dat G, D en P twee woorden hebben vervalt.
- **Later:** zie _De kolom heet "de nul"_ in `site/` (23 december 2026, #2493).
