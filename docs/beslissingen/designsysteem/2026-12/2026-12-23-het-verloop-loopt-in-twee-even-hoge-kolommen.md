# Het verloop loopt in twee even hoge kolommen

- **Datum:** 23 december 2026
- **Besluit:** vanaf 40 rem lopen de twee helften van `MatchTimeline` als één lijst door twee CSS-kolommen van ongeveer even hoog (#2452).
  "Verlenging" en "Minuut onbekend" staan er, zoals eerst, over de volle breedte onder.
  De volgorde in de HTML verandert niet.
  Een gebeurtenis breekt niet, en een kop blijft bij wat erop volgt.
  Een blok met hoogstens twee gebeurtenissen blijft heel.
  In een langer blok is de kop een ondeelbaar vak met ruimte eronder, en een negatieve marge trekt de lijst erin.
  Op papier geldt hetzelfde; Safari drukt geen CSS-kolommen af en geeft daar één kolom.
- **Waarom:** de kaart wordt korter, zonder lege plek onder de kortste helft.
  Firefox en Safari negeren `break-after: avoid` op een kop.
- **Alternatieven:** een kolom per helft, met een lege plek onder de kortste; verlenging mee laten lopen in de kolommen; alleen `break-after: avoid` (dan eindigt in Safari en Firefox soms een kolom op een kop); een kop en de eerste regel samen in een vak (dat verandert de HTML).
