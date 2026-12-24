# In Firefox staan de helften van het verloop op papier met floats naast elkaar

- **Datum:** 14 december 2026
- **Besluit:** in Firefox is het verloop van een wedstrijd op papier geen container, en staan de helften met floats naast elkaar (#2113).
  De regels staan achter `@supports (-moz-appearance: none)`, los van de kopie van de containerquery.
- **Waarom:** Firefox houdt op papier een container en een grid met twee kolommen heel.
  Was het verloop hoger dan de rest van het vel, dan schoof het door en bleef een half lege kaart achter.
  Op een liggend vel was het hoger dan een vel: toen stonden de regels over elkaar, met een pictogram over de minuut.
- **Alternatieven:** één kolom op papier (meer vellen); de regels voor alle browsers (Chrome deelt een grid wel).
- **Later:** Chrome en Safari krijgen het verloop op papier nu ook zonder grid, maar met een float en een blok ernaast (15 december 2026, #2141).
  Firefox houdt de eigen vorm met twee floats.
- **Later:** 23 december 2026 (#2452): de floats zijn weg.
  Firefox maakt van het verloop op papier nog steeds geen container, en geeft het vanaf 40 rem papier twee kolommen.
