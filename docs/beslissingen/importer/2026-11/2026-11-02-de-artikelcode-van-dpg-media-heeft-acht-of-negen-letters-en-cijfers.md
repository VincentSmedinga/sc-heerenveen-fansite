# De artikelcode van DPG Media heeft acht of negen letters en cijfers

- **Datum:** 2 november 2026
- **Besluit:** `dpgMediaThread` leest een code van acht of negen letters en cijfers achter de `~` aan het eind van het pad.
  Elke andere lengte geeft geen sleutel.
- **Waarom:** op 2 november 2026 hadden in drie feeds van het Algemeen Dagblad en De Gelderlander (66 verschillende codes) alle codes 8 of 9 tekens, 10 van de 90 links had er negen, en geen enkele een andere lengte.
  Het artikel over St. Juste (`~a25b60e29`) stond daardoor twee keer op `/nieuws`, want zonder sleutel voegt de bewaking niets samen.
  De bestaande berichten krijgen hun sleutel bij de eerstvolgende import (`backfillThreadKeys`), zonder handwerk.
- **Alternatieven:** acht of meer tekens (kan het id van iets anders pakken).
  Alleen hexadecimale tekens met een `a` voorop (strenger dan nodig, en de verzonnen feeds gebruiken `ag…`).
  Acht tot en met tien (een gok boven wat we zagen).
  Een sleutel uit de kop (de kop verandert juist).
