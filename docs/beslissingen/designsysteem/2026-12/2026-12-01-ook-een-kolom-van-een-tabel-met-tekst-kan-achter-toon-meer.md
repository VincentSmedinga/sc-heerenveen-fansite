# Ook een kolom van een tabel met tekst kan achter "Toon meer"

- **Datum:** 1 december 2026
- **Besluit:** een kolom van `DataTable` met `appearance="text"` kan als `{ more: true, name }` worden gegeven, net als een kolom van een tabel met cijfers (#1819).
  In een `DataTable.More` is ze op een smalle kaart verborgen tot de bezoeker op "Toon meer" drukt.
- **Waarom:** de kaarten per seizoen van Beker en Europa hebben een link in een cel en tekst die moet kunnen afbreken, en dat kan alleen in een tabel met tekst.
  Een tabel die niet past, verbergt een kolom, zoals elke tabel.
- **Alternatieven:** de kolom laten opvouwen onder de rijkop (`fold`; de kaart heeft dan geen "Toon meer"); een link in een cel van een tabel met cijfers (cijfercellen breken niet af, dus "Uitgeschakeld in de achtste finale" maakt de tabel te breed).
