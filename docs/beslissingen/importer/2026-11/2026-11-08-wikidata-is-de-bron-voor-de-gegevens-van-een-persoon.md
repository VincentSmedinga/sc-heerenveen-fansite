# Wikidata is de bron voor de gegevens van een persoon

- **Datum:** 8 november 2026
- **Besluit:** de importer leest per persoon het item van Wikidata via `Special:EntityData/Q….json`, met de fetcher (#898).
  Uit het item komen de geboortedatum (`P569`), de geboorteplaats (`P19`), de nationaliteiten (`P27`) en de posities (`P413`).
  - **De rang:** een uitspraak met de rang "deprecated" telt niet, en bij een voorkeursrang telt alleen de voorkeur.
  - **De datum:** een datum met een precisie grover dan een jaar blijft leeg.
  - **De namen:** landen, plaatsen en posities komen uit hun eigen item, het Nederlandse label of anders het Engelse, één keer per Q-nummer.
    Een Q-nummer zonder een van beide labels geeft een waarschuwing met `Persons:` en wordt overgeslagen.
  - **Het logboek:** `persons (Wikidata): …` noemt per run hoeveel personen zijn gelezen en wat ze kregen, en `pnpm run import:status` toont de totalen.
  - **De licentie:** we nemen alleen feiten over die Wikidata zelf onder CC0 publiceert, geen foto's en geen tekst.
    De bronvermelding op de site (`SourceCredit`) verandert niet.
- **Waarom:** de `robots.txt` laat dat adres toe (`Allow: /wiki/Special:EntityData/*.`, getoetst met onze eigen `parseRobots` op de `robots.txt` van 8 november 2026), de gegevens zijn gestructureerd en CC0, en de Wikipedia-infobox heeft geen veld voor nationaliteit en een vrije tekst voor de positie.
- **Alternatieven:** alleen de infobox van de Nederlandse Wikipedia (geen nationaliteit, een positie als tekst); Wikidata met de infobox als terugval (twee lezers voor één issue).
- **Gevolg:** dit vervangt de aanname dat Wikidata niet bereikbaar is (zie de regels **Later** bij de oudere besluiten).
  De API onder `/w/` en de pagina's `Special:Search` en `Special:ItemByTitle` blijven geweigerd, en de importer vraagt ze niet.
