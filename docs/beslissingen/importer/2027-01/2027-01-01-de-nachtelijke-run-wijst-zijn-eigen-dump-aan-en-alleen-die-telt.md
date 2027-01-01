# De nachtelijke run wijst zijn eigen dump aan, en alleen die telt

- **Datum:** 1 januari 2027
- **Besluit:** de cronregel van de back-up zet `BACKUP_NIGHTLY=1`.
  Zo'n dump heet `<database>-<moment>-nightly.sql.gz` (#3046).
  - Alleen die dumps noemt het dagrapport; een dump van een deploy, een import, een andere workflow of met de hand noemt het niet.
  - Alleen die runs tellen voor de mail over een back-up die blijft mislukken, voor mislukken en voor weer werken.
  - Bewaren, opruimen en terugzetten gaan voor alle dumps hetzelfde.
- **Waarom:** alleen wat aangewezen is, telt, dus een dump met de hand of van een workflow telt nooit per ongeluk mee.
  Een versie van vóór dit besluit negeert de instelling, dus de cronregel kan eerst veranderen.
  Een verse dump van een deploy naast een mislukte nacht stelt ten onrechte gerust, en zette de teller van de mail terug.
- **Nadeel:** de eigenaar past de cronregel op de host aan.
  Na een terugval naar een oudere versie ruimt die de nachtelijke dumps niet op.
- **Alternatieven:**
  - De workflows hun eigen dumps laten aanwijzen: geen stap op de host, maar een dump met de hand telt dan mee.
  - Het logboek van cron lezen: breekbaar.
  - Een apart bestand in de map dat de nachtelijke dump noemt: een tweede stand die kan verschillen van wat er staat.
  - De latere dump van een deploy erbij noemen, of "vannacht niet gelukt" schrijven: de regel gaat over de nacht.
