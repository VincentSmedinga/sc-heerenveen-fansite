# Wat in de velden van de doelpuntenmakers geen doelpunt is, valt weg

- **Datum:** 26 oktober 2026
- **Besluit:** de import leest in `goals1` en `goals2` het sjabloon `goal`, met zijn minuten en `e.d.` of `pen.` erachter, en een naam per regel.
  Een rode kaart (`{{rode kaart}}`) en een gemiste penalty (`{{penmis}}`) zijn bekend en geen doelpunt, dus ze vallen weg.
  Elke andere onbekende opbouw (een ander sjabloon, een doelpunt zonder naam, een minuut van 0) is een regel die we niet kunnen lezen: de wedstrijd krijgt dan geen doelpuntenmakers en de import waarschuwt.
- **Waarom:** de pagina's van de beker en de competitie van afgelopen seizoen hebben drie soorten sjablonen in deze velden (`goal`, `rode kaart` en `penmis`), en alleen `goal` is een doelpunt.
  Een ander sjabloon, zoals een gele kaart, hebben we niet gezien en we kennen zijn naam niet, en dan is de waarschuwing beter dan een gok.
- **Alternatieven:** elk onbekend sjabloon negeren (een doelpunt dat in een ander sjabloon staat, valt dan stil weg, en de controle met de uitslag vangt dat alleen als het aantal verschilt).
- **Later:** zie _De lezer neemt `o.g.` als eigen doelpunt en `p` als strafschop, en geen andere deelcode_ in `importer/` (4 november 2026): `o.g.` telt als `e.d.` en `p` als `pen.`.
  Elke andere deelcode blijft een regel die we niet kunnen lezen.
- **Later:** zie _De gemiste strafschoppen van Wikipedia komen in een eigen tabel, naast `match_incidents`_ in `importer/` (17 december 2026): een gemiste strafschop (`{{penmis}}`) valt niet meer weg maar komt in `match_penalty_misses`, en blijft een doelpunt niet.
  Een rode kaart valt nog steeds weg.
