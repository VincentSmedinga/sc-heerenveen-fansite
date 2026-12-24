# Een tegenstander krijgt zijn persoon ook als alleen een tussennaam verschilt

- **Datum:** 19 december 2026
- **Besluit:** `linkOpponentPersons` krijgt een laatste stap voor een regel van de tegenstander (#2204).
  Hij geldt als de selectie en het doelpunt niets geven, het paar van naam en club niet op `opponentPersonExceptions` staat en de volledige naam van niemand is.
  Past de volledige naam bij twee of meer personen, dan blijft de regel dus leeg, ook als een derde persoon een tussennaam heeft.
  - **Wat past:** beide namen hebben, zonder letter- of accentverschil, minstens twee woorden en de ene heeft er meer dan de andere.
    Het eerste en het laatste woord zijn gelijk, en alle woorden van de korte naam staan in dezelfde volgorde in de lange.
    Heeft de persoon een tussenvoegsel (`family_name_prefix`), dan staat dat in beide namen.
  - **Hoeveel:** alleen bij precies één persoon; bij twee of meer telt de regel als "past bij meer dan één persoon".
  - **Alle regels zonder persoon**, niet alleen spelers uit de selectie: ook bestaande regels, bij het opslaan van een verslag en bij het importeren van een verslag.
    De regel van de selectie blijft de naam precies vergelijken.
    Een naam die zo een persoon krijgt, zoekt de import niet meer op Wikipedia.
  - **Logboek:** elke koppeling staat er met de naam in de opstelling, de naam van de persoon en de club, en de telling noemt ze apart.
  - **Herstellen:** zet de naam en de club op `opponentPersonExceptions` en sla het verslag van die wedstrijd opnieuw op in het beheer.
    Alleen op de lijst zetten haalt een bestaande koppeling niet weg.
- **Waarom:** bronnen zoals de bestanden van TheStatsAPI schrijven soms een tussennaam die wij niet hebben, of andersom, en dan linkt de wedstrijd niet naar de speler.
  Op de kopie van acceptatie van 19 december 2026 gaf de stap 12 regels (9 namen) een persoon, en elke koppeling is nagelezen en klopt.
  We hebben van een club alleen de huidige selectie, niet die per seizoen, dus alleen de selectie zou maar 4 van de 12 koppelen.
  Met het logboek is elke koppeling na te lezen zonder nieuw scherm of mechanisme.
- **Alternatieven:** alleen het eerste en laatste woord vergelijken (ziet een weggelaten tussenvoegsel als tussennaam); het eerste woord met de hele achternaam (vindt maar 9 regels); alleen personen uit de huidige selectie van de club; de uitzonderingslijst ook bestaande koppelingen laten weghalen; alleen een telling in het logboek.
- **Let op:** bekende zwakke plekken zijn een naamgenoot van wie we maar één persoon kennen (zoals vader en zoon), een dubbele achternaam zonder tussenvoegsel en een tussenvoegsel dat alleen de opstelling heeft.
- **Later:** zie _Een keuze met de hand geldt per club en naam, gaat voor elke regel en kan ook "niemand" zijn_ in `importer/`: een foute koppeling herstelt de redactie nu in het beheer; de lijst houdt nog nieuwe koppelingen tegen.
- **Later:** zie _Een koppeling die er is, blijft staan_ in `importer/` (22 december 2026): een verslag dat de import opnieuw opslaat, houdt de personen die de regels hadden, behalve die van een paar op de lijst.
