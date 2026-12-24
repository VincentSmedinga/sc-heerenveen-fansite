# De werkbalk staat naast de kop, de terugkeerlink heeft een gebied, en Kop 1 en Kop 2 krijgen meer lucht

- **Datum:** 16 november 2026
- **Besluit:** `Page.Toolbar` zit in het gebied `toolbar`, en de pagina bepaalt waar dat gebied staat (#1324).
  De openbare pagina's zetten het vanaf 52 rem in de rij van de kop, in de tweede kolom (`'head toolbar'`), met zijn bovenkant op de bovenkant van de kop; het beheer houdt een eigen rij over de hele breedte.
  De werkbalk is een plek met een eigen breedte (`container-type: inline-size`), dus de bedieningselementen slaan om binnen de kolom, en een schakelaar die breder is dan de kolom neemt zelf de strakke stap.
  Er is geen terugvalrij onder de kop.
- **Besluit:** `Page.Back` is een cel in het gebied `back`, voor een terugkeerlink boven de kop.
  Vanaf 52 rem staat het gebied in een rij over de hele breedte, onder 52 rem is het de eerste rij.
  De ruimte onder de link is de middelgrote stap, op elke breedte, zodat de link dicht bij de kop staat.
  `Page.Title` blijft bestaan voor de pagina's die een kop met één bediening ernaast willen; de pagina van een speler gebruikt het niet meer.
- **Besluit:** `--hf-heading-1-line-height` en `--hf-heading-2-line-height` zijn 1,15 (was 1 en 1,05), net als Kop 3.
- **Waarom:** een naam die op twee regels staat, heeft ruimte tussen de regels nodig, en Kop 1 zou anders losser zijn dan Kop 2.
  Het component beslist over de strakke stap en de pagina over het gebied, zodat geen pagina zijn eigen indeling van de werkbalk bepaalt.
- **Alternatieven:** alleen Kop 1 aanpassen (Kop 1 wordt dan losser dan Kop 2); de werkbalk in `Page.Title` zetten; een eigenschap op `Page.Toolbar` die de plek kiest.
- **Later:** vervangt de regel _Een werkbalk onder de kop_ in _Een pagina is een raster met benoemde gebieden, met een werkbalk onder de kop_ (12 november 2026), en vult _Een strakke stap op een smalle plek_ aan: de werkbalk is nu de tweede kolom naast de kop.
