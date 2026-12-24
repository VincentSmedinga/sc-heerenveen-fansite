# Alle koppen en titels breken in balans

- **Datum:** 26 oktober 2026
- **Besluit:** niet alleen `h1` tot en met `h6`, maar ook de kop van een nieuwsbericht en andere titels die over meer regels kunnen lopen, krijgen `text-wrap: balance`.
  De regel staat één keer, in `heading.css`, bij de klasse `.hf-headline` in de typografielaag, binnen `@supports (text-wrap: balance)` zoals de koppen.
  Zo krijgen de kop in `NewsItem` en de titel in `DiscussionItem` hem, en elk component dat de klasse later gebruikt.
  De titel in `ArticleCard` is een `h3` en had hem al.
  Geen component heeft een eigen regel.
- **Aangevuld op 26 oktober 2026, op verzoek van de projecteigenaar:** ook de wedstrijdregel (`.hf-match-clubs`), de inleiding van een pagina (`.hf-intro`), de hulptekst en de foutmelding van een veld (`.hf-field-hint`, `.hf-field-error`) en de regels van `ErrorSummary` breken in balans.
  Elk heeft de regel één keer, in het bestand van zijn eigen stijl of component, binnen dezelfde `@supports`.
  Knoppen en de footer zijn niet aangepast.
  `text-wrap: pretty` blijft buiten beeld: Firefox heeft het nog niet.
- **Waarom:** een kop met één woord alleen op de tweede regel ziet er onrustig uit en leest slechter.
  Balance verdeelt de woorden over de regels van een korte tekst, zonder dat de kop breder of smaller wordt.
  Het hoort bij de koppen die we al zo zetten, ook al zijn ze geen `h`-element.
  `overflow-wrap: anywhere` van de componenten blijft werken: een heel lang woord breekt, en de pagina scrolt niet opzij.
- **Let op:** `text-wrap: balance` wordt op 13 november 2026 'widely available' (zie _Functies die nog niet zover zijn_).
  Meldt Stylelint de `@supports` dan als overbodig, dan gaat hij weg, zowel bij `.hf-headline` als bij de koppen.
  Een test (`heading-css.test.ts`) leest de CSS en controleert dat de regel er staat, op één plek, binnen die `@supports`.
- **Alternatieven:** het alleen op de `h`-elementen laten (de koppen van het nieuws, het meest gelezen deel van de site, houden dan het probleem); `text-wrap: pretty` op alle tekst (werkt nog niet in alle browsers, en het is bedoeld voor lange tekst); een eigen regel per component (meer plaatsen om bij te houden).
- **Later:** sinds 30 november 2026 staat `text-wrap: balance` niet meer in `@supports`, want het is 'widely available' (zie _Functies die nog niet zover zijn: `@supports`, of een tijdelijke uitzondering_ in `werkruimte/`).
  De koppen, `.hf-headline` en de andere titels en teksten houden de regel, nu in hun gewone regel of in een eigen regel zonder voorwaarde.
  `heading-css.test.ts` controleert dat elk van die selectors hem één keer zet.
