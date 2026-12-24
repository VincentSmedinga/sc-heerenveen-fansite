# Een datum als lijst van mogelijke dagen lezen we als een reeks van dagen

- **Datum:** 6 december 2026
- **Besluit:** de reader leest een lijst van dagen in één maand, met komma's en `of` of `en` voor de laatste dag (#1979).
  Voorbeelden zijn `12, 13 of 14 januari 2027`, `12 of 13 januari 2027` en `12 en 13 januari 2027`.
  De import bewaart zo'n datum zoals een reeks van dagen: de eerste dag in `match_date`, de tekst van Wikipedia in `date_text` en geen aftrap.
  De site toont de tekst zonder jaar en zonder "weekend", zoals "12, 13 of 14 januari".
  De laatste dag van de lijst telt als de laatste dag waarop de wedstrijd gespeeld kan worden.
  Een lijst met een dag die niet bestaat, een dag die niet na de vorige komt of zonder jaar, blijft een datum die we niet kennen.
- **Waarom:** de KNVB noemt bij een loting vaak drie mogelijke dagen.
  Dat is dezelfde soort datum als een weekend.
- **Alternatieven:** de lijst als fout laten staan (het seizoen staat dan weken stil tot de KNVB de dagen vastlegt).
