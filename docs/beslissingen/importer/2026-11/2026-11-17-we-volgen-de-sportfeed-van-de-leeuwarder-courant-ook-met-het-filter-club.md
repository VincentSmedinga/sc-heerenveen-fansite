# We volgen de sportfeed van de Leeuwarder Courant ook, met het filter `club`

- **Datum:** 17 november 2026
- **Besluit:** we volgen de sportfeed van de Leeuwarder Courant (`https://www.lc.nl/sport/rss/`) ook, met het filter `club`, in plaats van losse artikelen met de hand toe te voegen.
  De feed over de club (`https://www.lc.nl/sport/sc-heerenveen/rss/`) blijft op `none`.
  Het staat in `realSources` als tweede feed van dezelfde bron (#1353).
- **Waarom:** de krant zet verhalen over mensen van de club soms onder de algemene sportrubriek, en de feed over de club mist ze dan, zoals het artikel over Foppe de Haan als bondscoach van Tuvalu.
  Het filter bepaalt wat erdoor komt, en de sportfeed geeft zo'n drie nieuwe berichten in tien dagen, dus er is geen opruimwerk.
  Het past bij _We nemen het AD, met het filter `club`_ en de andere brede feeds.
- **Gemeten** (17 november 2026): 50 berichten, 10 `relevant`, 2 `doubtful`, 38 `irrelevant`, geen overgeslagen (zie [`bronnen.md`](../../../bronnen.md)).
- **Alternatieven:** losse artikelen met de hand toevoegen (elk gemist artikel blijft gemist tot iemand het ziet, en het beheer heeft er geen scherm voor).
