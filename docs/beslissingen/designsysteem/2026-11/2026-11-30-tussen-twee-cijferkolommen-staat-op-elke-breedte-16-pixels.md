# Tussen twee cijferkolommen staat op elke breedte 16 pixels

- **Datum:** 30 november 2026
- **Besluit:** elke cijferkolom houdt op elke breedte `--hf-space-s` aan beide kanten (#1782).
- **Waarom:** twee getallen naast elkaar houd je zo in één oogopslag uit elkaar.
  Het is de basiswaarde van de tabel, dus de uitzonderingen vervallen.
- **Alternatieven:** 8 pixels (lange getallen blijven dicht op elkaar, en op een breed scherm is het minder dan nu); 12 pixels (twee stappen in plaats van één); de krapte op smalle tabellen houden.
- **Gevolg:** meer namen en woorden breken af.
- **Keuzes bij het bouwen:**
  - Alleen de tabellen van `DataTable.Group` en de kolommen met tekens in het beheer houden hun ruimte.
    In de tabel van een strafschoppenserie houden de namen hun ruimte; de kolommen Nr. en Stand krijgen die van een cijferkolom.
    Een test leest elk CSS-bestand en faalt als een regel voor een cel opzij minder dan `--hf-space-s` zet, buiten die uitzonderingen.
- **Later:** zie _In een smalle tabel met namen of dagen blijven woorden heel, met minder ruimte opzij_ (27 december 2026): in die tabellen is het in een smalle kaart 8 pixels.
- **Later:** zie _Op een telefoon heeft de tabel met basisspelers per positie 8 pixels opzij_ (29 december 2026): ook die tabel is een uitzondering.
- **Later:** zie _Elke tabel op de publieke site heeft dezelfde ruimte opzij_ (30 december 2026): de latere uitzonderingen vervallen, behalve die van de basisspelers per positie.
- **Later:** zie _Onder het seizoensveld staan de plekken met concurrentie als balken_ (30 december 2026): ook de uitzondering van de basisspelers per positie is vervallen.
