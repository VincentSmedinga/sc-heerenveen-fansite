# Het jubileumboek voegt een speler die we kennen toe aan de selectie

- **Datum:** 31 december 2026
- **Besluit:** staat een speler van ons niet in `players` van zijn seizoen, dan doet de stap `jubileumboek` een van drie dingen.
  Kennen we precies één persoon met precies die naam, dan krijgt die een rij in `players`.
  Staat de naam in `newPlayers` van het seizoensbestand, dan maakt de stap een persoon en een rij.
  Anders stopt hij, en stelt de naam voor die we kennen en die het dichtst bij komt.
  Wat de stap toevoegt, bewaart hij bij de wedstrijd in `match_book_originals`, zodat de opdracht die het boek verwijdert alleen dat weer weghaalt.
  Die opdracht laat een rij of persoon staan die iets anders gebruikt.
- **Waarom:** de meeste namen die ontbreken, zijn spelers die we al kennen.
  Een verkeerd gelezen letter mag nooit een tweede speler met een eigen pagina worden, dus alleen de lijst maakt een persoon, en een voorstel koppelt niets.
  De tabel is al privé en is al wat de verwijderopdracht leest, dus er is geen migratie nodig.
- **Alternatieven:** elke ontbrekende speler met de hand in Beheer toevoegen (veel werk, en de opdracht die het boek verwijdert haalt die niet weg);
  een nieuwe waarde voor `players.source` of een eigen tabel (een migratie);
  een naam die bijna past zelf koppelen (kan de verkeerde speler zijn).
