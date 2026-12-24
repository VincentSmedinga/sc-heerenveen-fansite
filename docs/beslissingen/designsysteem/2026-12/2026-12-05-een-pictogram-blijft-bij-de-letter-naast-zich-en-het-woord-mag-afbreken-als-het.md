# Een pictogram blijft bij de letter naast zich, en het woord mag afbreken als het niet op een regel past

- **Datum:** 5 december 2026
- **Besluit:** `attachIcon` zet het pictogram met alleen de letter ernaast in een groep die niet afbreekt (`hf-icon-tail` of `hf-icon-head`) (#1793).
  Het hele woord staat eromheen in een `span` met `overflow-wrap: anywhere` (`hf-icon-word`).
  - Een woord dat op een regel past, blijft heel: de regel breekt ervoor, zoals eerst.
  - Een woord dat langer is dan de regel, zoals "doelpuntenmakers" met tekst op 200 procent op 320 pixels, breekt af.
    Het pictogram blijft bij de laatste letter, binnen de knop of de kaart.
  - Dit geldt voor `Link`, `CardLink`, `Button`, `Pagination` en de keuzes van `SegmentedControl` en `SegmentedLinks`.
    `keep: 'letter'` blijft voor een e-mailadres en een kop met een anker, waar het element zelf zegt hoe het woord breekt.
  - Een `Disclosure` laat een woord van de samenvatting afbreken als het niet op de regel past, zodat de pijl binnen de rand blijft.
- **Waarom:** met de groep om het hele woord maakten "Alle doelpuntenmakers", "Per thuiswedstrijd" en de links op `/bronnen` en `/privacy` een pagina op 320 pixels te breed.
  Het pictogram van de knop met alle hoofdtrainers stond buiten de knop.
  Een breuk vóór het pictogram is er in Chromium en WebKit altijd, ook met `overflow-wrap`.
  Daarom moet de letter in de groep, en kan het hele woord dat niet zijn.
- **Alternatieven:** een woordverbinder (U+2060) tussen het woord en het pictogram; de browser breekt dan toch ervoor als het woord net past en het pictogram niet.
  De groep als `inline-flex`; dan valt de onderstreping van een link weg.
  Het pictogram met CSS achter het woord; elk pictogram is een eigen `svg`.
