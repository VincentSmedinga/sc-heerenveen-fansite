# Een feed heeft een filter, `none` of `club`, en de importer beoordeelt elk bericht opnieuw

- **Datum:** 25 oktober 2026
- **Besluit:** `feeds.filter` is `none` (de feed gaat alleen over de club; zo staat het nu) of `club`, en begint op `none`.
  `items.relevance` is `relevant`, `doubtful` of `irrelevant` en begint op `relevant`.
  De migratie laat daarom elk bestaand bericht `relevant` en elke bestaande feed `none`.
  De waarde van een feed met `club` stellen we in met een SQL-opdracht, die in de README van de importer staat; de seed laat `filter` met rust, zodat een ingestelde waarde een nieuwe seed overleeft.
  Een scherm daarvoor komt niet in dit issue.
- **Hoe de importer het doet:** bij elke run beoordeelt hij elk bericht van een feed met `club`, ook een bericht dat hij al had, zodat een betere regel op oude berichten werkt.
  Een andere waarde telt als bijgewerkt.
  Bij een feed met `none` is de waarde altijd `relevant`.
  Een verborgen bericht (`hidden_at`) houdt zijn waarde, in de query zelf, net als de andere kolommen (zie _De importer laat een verborgen bericht met rust, in de query zelf_).
  Het logboek van een run (`import_results`) krijgt per feed drie tellers, `relevant`, `doubtful` en `irrelevant`: wat het filter van elk bericht in de feed vond, ook van een verborgen bericht.
  Het verslag van de opdracht heeft ze erbij.
- **Waarom:** een nieuwe feed wordt zo een regel in de database, en zonder filter verandert er voor de twee bronnen van nu niets.
  De waarde bij elke run opnieuw bepalen maakt van het filter een regel en geen stempel: wie een naam toevoegt, ziet het resultaat bij de volgende run, zonder een aparte opdracht.
- **Alternatieven:** het filter in de configuratie van de importer of op de bron (een feed van dezelfde bron kan anders zijn); alleen bij een nieuw bericht beoordelen (een betere regel werkt dan nooit op wat er al is); `relevance` overschrijven voor een verborgen bericht (dat gaat tegen #75 in).
- **Later:** zie _Omrop Fryslân is de eerste regionale bron, met het filter `club` vanaf de seed_; voor een nieuwe feed in `realSources` stelt de seed het filter in, bij het toevoegen van de feed.
