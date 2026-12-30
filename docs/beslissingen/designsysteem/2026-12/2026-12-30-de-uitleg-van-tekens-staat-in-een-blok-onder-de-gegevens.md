# De uitleg van tekens staat in één blok onder de gegevens

- **Datum:** 30 december 2026
- **Besluit:** de uitleg van tekens staat in één blok direct onder de gegevens, in de vorm van de legenda onder een tabel.
  Na de legenda staat witruimte voor elke volgende tekst, ook voor uitleg die geen pictogram of afkorting heeft.
  Dit vervangt voor de ruimte de beslissing _Uitleg bij een rij is een voetnoot met een sterretje_ van 30 november 2026, waarin de voetnoten direct onder de legenda staan.
- **Waarom:** een bezoeker zoekt elk teken op dezelfde plek.
- **Alternatieven:** losse alinea's per teken; de uitleg in de regel onderaan.
- **Keuzes bij het bouwen:**
  - Een tabel krijgt het blok als `legend`, met `legendOf`; `TopScorersTable` krijgt `notes`.
  - Gegevens zonder tabel krijgen het component `SignLegend`.
  - In de kaart Per seizoen van een speler staat de zin over het streepje op een eigen regel, en de andere zinnen samen op de regel erna.
