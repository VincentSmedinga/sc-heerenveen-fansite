# Een persoon zonder sterfdatum wordt elke 30 dagen opnieuw gelezen

- **Datum:** 11 november 2026
- **Besluit:** de importer leest `P570` (de sterfdatum) uit het item, met dezelfde regels als `P569`, en bewaart hem in `persons.death_date` met de precisie in `death_date_precision` en de bron in `death_date_source` (#1147).
  - **De rang en de precisie:** een uitspraak met de rang "deprecated" telt niet, en een datum grover dan een jaar blijft leeg.
  - **Opnieuw lezen:** een persoon zonder sterfdatum wordt opnieuw gelezen als zijn laatste lezing 30 dagen of langer geleden is (`rereadAfterDays`), de oudste lezing eerst, binnen dezelfde 200 per run.
    Een persoon die nog nooit is gelezen gaat voor.
    Een persoon die bij de eerste lezing geen Q-nummer had, wordt ook opnieuw bekeken, met de pagina-informatie van zijn artikel.
    Een lezing van 29 dagen geleden telt niet en een van 31 dagen wel.
  - **Niets nieuws:** de nieuwe lezing gebruikt dezelfde fetcher, `robots.txt`-controle en vergrendeling, en vraagt alleen `Special:EntityData` en, zoals eerder, de pagina-informatie.
  - **Een jaar van de redactie** (`manual`) vervangt de importer nooit, en zo'n persoon wordt niet opnieuw gelezen zolang het jaar er staat.
  - **Het logboek** noemt het aantal opnieuw gelezen personen: `persons (Wikidata): 3 persons read (3 read again), …`, en niets over een persoon.
- **Waarom:** dat zijn ongeveer 16 verzoeken per dag bij 467 personen, met de bestaande fetcher, en een sterfdatum is binnen een maand zichtbaar.
- **Alternatieven:** elke 90 dagen (een sterfdatum duurt tot drie maanden); alleen een persoon zonder Q-nummer opnieuw lezen (een latere dood komt dan nooit binnen).
- **Later:** vervangt "een persoon wordt één keer gelezen" uit _De stap geldt voor alle personen, ook tegenstanders_ (8 november 2026).
