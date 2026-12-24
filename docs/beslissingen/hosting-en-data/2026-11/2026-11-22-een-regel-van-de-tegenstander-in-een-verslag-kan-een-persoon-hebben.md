# Een regel van de tegenstander in een verslag kan een persoon hebben

- **Datum:** 22 november 2026
- **Besluit:** migratie 0111 zet `match_appearances.person_id` neer (#1544): leeg toegestaan, verwijzend naar `persons` met `ON DELETE SET NULL`, met een index.
  Een regel van ons houdt de kolom leeg, want onze spelers hebben hun persoon al via `player_id`.
  Een speler van de tegenstander krijgt nog steeds geen rij in `players`.
  De database kan dat niet controleren: MariaDB staat geen check toe op een kolom die een verwijderde persoon op leeg zet (fout 1901, net als bij `player_id`).
  `linkOpponentPersons` geeft daarom alleen een persoon aan een regel die niet van ons is.
- **Waarom:** een naam is geen identiteit.
  Zonder persoon kunnen we niet zien dat dezelfde man in meer wedstrijden speelde, of dat een speler van ons eerder tegen ons speelde (zie #1540).
- **Alternatieven:** een rij in `players` voor elke tegenstander (die tabel is van ons en per seizoen); een eigen tabel met speler-id's voor tegenstanders; alles op de naam laten.
