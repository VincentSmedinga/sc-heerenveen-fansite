# Een volgend deel van een spoor begint onder het vorige en is daar uitgemaskerd

- **Datum:** 27 december 2026
- **Besluit:** in een spoor met delen is het groen het eerste deel van een flex-rij, niet een laag erboven (#2795).
  Elk volgend deel begint een hoek eerder, en een CSS-`mask` knipt het uit rond het ronde einde van het deel ervoor.
- **Waarom:** de vullingen zijn doorzichtig.
  Lagen die over elkaar liggen, zouden door elkaar schijnen.
  Als deel van de rij krijgen ook het groen en het grijs hun 4 pixels.
- **Alternatieven:** dekkende kleuren, gemengd met de kleur van de kaart (dan heeft elke soort kaart een eigen kleur nodig); het groen los boven de rij houden (dan kan een smal grijs deel eronder verdwijnen).
