# Spelers hebben een vaste `id`, en doelpunten verwijzen ernaar

- **Datum:** 26 oktober 2026
- **Besluit:** een doelpunt van een speler van ons verwijst met `player_id` naar zijn rij in `players`.
  De rij houdt zijn `id` bij elke import.
  Een speler die uit de selectie verdwijnt, blijft staan als "niet meer in de selectie".
- **Waarom:** een naam in tekst koppelt twee spelers met dezelfde achternaam aan elkaar, en een achternaam komt niet overeen met de volledige naam in de selectie.
  Een verwijzing naar de rij maakt de topscorers juist, en geeft latere functies (een pagina per speler, statistieken) een vaste plek.
  De selectie moet daarvoor worden bijgewerkt en niet vervangen, anders breekt elke nieuwe import de verwijzingen.
- **Hoe:** `players` heeft `in_squad` en `left_squad_at`, en `match_goals` heeft `player_id` (`ON DELETE SET NULL`) en `wikipedia_page`.
  De import van de selectie zoekt een speler op zijn pagina en anders op zijn naam, zonder accenten en hoofdletters, en past hem aan: een nieuwe speler komt erbij, naam, positie, rugnummer en pagina worden bijgewerkt, en wie terugkomt staat weer in de selectie.
  Wie uit de tabel verdwijnt, krijgt `in_squad` onwaar en het moment in `left_squad_at`, en blijft staan met zijn doelpunten.
  `listSquad` toont alleen de spelers die in de selectie staan, dus ook de lijst van #107.
  De kaart met doelpuntenmakers telt een gekoppeld doelpunt per `id` en toont de volledige naam, een doelpunt zonder speler per naam als een eigen rij.
- **Alternatieven:** doorgaan met namen in tekst en per naam tellen (twee spelers met dezelfde achternaam tellen samen); de verwijzing maken met de zoekterm of de achternaam (breekt bij dezelfde achternaam); de selectie bij elke lezing vervangen en de doelpunten opnieuw koppelen (de `id`'s veranderen, dus een link of een pagina per speler breekt later).
- **Later:** een doelpunt zonder speler maar met een Wikipedia-pagina telt sinds 30 oktober 2026 voor die pagina en toont de titel als volledige naam; zie _Zonder koppeling is de naam van een doelpuntenmaker de titel van zijn Wikipedia-pagina_.
- **Later:** elke doelpuntenmaker en elke speler van de selectie met een pagina heeft sinds 4 november 2026 ook een persoon met een eigen `id` (`person_id`), die alle titels van zijn artikel bij elkaar houdt; zie _Een speler is een persoon met een eigen `id`, en elke titel van zijn artikel hoort erbij_ in `hosting-en-data/`.
  De rijen van `players` blijven één per speler en seizoen.
- **Later:** de kaart met doelpuntenmakers telt sinds 5 november 2026 per persoon en niet meer per `id` van de speler; zie _De site telt per persoon en toont de bewaarde naam, en raadt niets_ in `site/`.
- **Later:** een rij in `players` heeft sinds 5 november 2026 een `source` (hoe volledig de bron was) en een positie die leeg mag zijn.
  De rij blijft één per speler en seizoen.
  Zie _Een rij in `players` blijft een speler in een seizoen, met een bron en soms zonder positie_ in `hosting-en-data/`.
  De import van de selectie schrijft `selectie` bij een nieuwe speler.
- **Later:** een speler met de bron `doelpunten` stond nooit in de tabel van de selectie en krijgt sinds 10 november 2026 dus ook niet "niet meer in de selectie".
  Staat hij later wel in de tabel, dan houdt hij zijn `id` en wordt zijn bron `selectie`.
  Zie _Een doelpuntenmaker met een eigen pagina wordt een speler van het seizoen_.
- **Later:** de import werkt sinds 10 november 2026 een veld dat de redactie zette niet meer bij, en een speler met de bron `redactie` krijgt niet "niet meer in de selectie"; zie _Wat de redactie van een speler zette, schrijft de import niet over_.
- **Later:** sinds 23 december 2026 zet de import in een afgelopen seizoen niemand terug in de selectie; zie _Een import zet in een afgelopen seizoen niemand terug in de selectie_ (#2412).
