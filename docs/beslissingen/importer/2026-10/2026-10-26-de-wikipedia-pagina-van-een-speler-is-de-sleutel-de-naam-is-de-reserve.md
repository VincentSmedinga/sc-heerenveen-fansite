# De Wikipedia-pagina van een speler is de sleutel, de naam is de reserve

- **Datum:** 26 oktober 2026
- **Besluit:** de importer koppelt eerst op de pagina van de link, dan op de volledige naam, dan op een achternaam die maar één speler heeft, en laat anders `player_id` leeg.
- **Waarom:** de pagina is wat Wikipedia zelf in de selectie en in de doelpunten gebruikt, en is uniek per speler.
  De volledige naam en de achternaam vangen schrijfwijzen op die de pagina niet geven, zonder een gok bij twee spelers met dezelfde achternaam.
- **Hoe:** de regels staan op één plek, `playerLinker` in `apps/importer/src/link-players.ts`, en de import van de wedstrijden past ze toe bij elke lezing.
  Alleen een doelpunt van een speler van ons krijgt een koppeling: een doelpunt van sc Heerenveen dat geen eigen doelpunt is, en een eigen doelpunt dat bij de tegenstander staat.
  De spelers van andere clubs staan niet in `players`.
  Bij de achternaam tellen ook spelers die niet meer in de selectie staan, zodat een vertrokken speler met dezelfde achternaam een gok niet verkeerd laat uitvallen.
  Een doelpunt van ons dat niet te koppelen is, houdt de wedstrijd bewaard en geeft een waarschuwing met het aantal en de namen, zodra de selectie is gelezen.
  `pnpm run import:status` toont hetzelfde aantal.
  Zo'n doelpunt krijgt zijn speler bij een latere lezing, want de import van de wedstrijden schrijft de doelpunten van een wedstrijd opnieuw als een koppeling verandert.
- **Alternatieven:** alleen op de achternaam koppelen (fout bij dezelfde achternaam); een koppeling met de hand in het beheer (er is geen redactieproces voor, en na elke transfer verouderd).
- **Later:** de importer koppelt sinds 4 november 2026 eerst op de persoon van de pagina (`person_id`), dan op de pagina, de volledige naam en de achternaam, zoals hierboven.
  Een doelpunt onder een doorverwijzing van de pagina van de speler krijgt zo zijn `player_id`.
  Hebben twee spelers van een seizoen dezelfde persoon, dan slaat de regel van de persoon over en beslist de pagina.
  Zie _Een titel wordt één keer opgevraagd, en een mislukt verzoek is een waarschuwing_.
- **Later:** zie _Een doelpuntenmaker met een eigen pagina wordt een speler van het seizoen_ (10 november 2026).
  Vindt geen regel de doelpuntenmaker en linkt het doelpunt naar zijn pagina, dan maakt de import hem als speler van het seizoen.
  De waarschuwing blijft voor een doelpunt zonder link.
- **Later:** zie _De import houdt de naam van de bron bij en koppelt ook op de naam van de persoon_ (26 november 2026): de naam en de achternaam zijn die van de bron of die van de persoon.
