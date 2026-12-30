# Ruimte komt uit vijf stappen, met gemiddeld als vaste keuze

- **Datum:** 31 oktober 2026
- **Besluit:** het designsysteem heeft vijf stappen voor de ruimte tussen dingen: `--hf-space-xs`, `--hf-space-s`, `--hf-space-m`, `--hf-space-l` en `--hf-space-xl`, in `tokens/space.css`.
  Gemiddeld (`m`) is de vaste keuze: twijfel je, neem hem.
  De CSS van een onderdeel gebruikt voor `padding`, `margin` en `gap` alleen die tokens, `0`, `auto` of `inherit`.
  Een optische correctie is geen ruimte en blijft een getal: 0,125 rem tussen twee kleine knoppen die bij elkaar horen.
  De betekenis van de stappen:
  - `xs` is het kleinste: een rand die net niet raakt, of twee dingen die bij elkaar horen.
  - `s` staat tussen tekst en iets anders kleins, zoals een pictogram of een label.
  - `m` staat tussen twee gelijke of vergelijkbare kleine onderdelen, en is de vaste keuze.
  - `l` zit tussen gemiddeld en het raster.
  - `xl` is de ruimte in het raster van de pagina, en het maximum: niets in een onderdeel is groter.
    Alleen de maten van de pagina zelf gaan erboven, zoals de ruimte onder de kolommen (tweemaal `xl`).
- **Waarom:** in 43 CSS-bestanden stonden 266 regels met `padding`, `margin` of `gap`, elk met een eigen getal: 0,5 rem (41 keer), 1 rem (35), 0,75 rem (23), 1,5 rem (22), 0,25 rem (17), 2 rem (8), 1,25 rem (6) en een paar losse waarden.
  Een kleine reeks met één vaste keuze maakt kiezen goedkoop, laat onderdelen op elkaar lijken en maakt een andere maat een wijziging op één plek.
  De stap volgt de betekenis en niet de dichtstbijzijnde waarde, zodat 0,75 rem niet willekeurig naar boven of naar beneden valt.
- **Hoe:** de stappen zijn 0,25, 0,5, 1, 1,5 en 2 rem, in de laag `hf.tokens`.
  `tokens/space-css.test.ts` leest de CSS van alle onderdelen en faalt op een getal in rem voor `padding`, `margin`, `gap` of een custom property met een van die woorden (of `space` of `gutter`) in de naam, zoals `weight-css.test.ts` dat voor gewichten doet.
  De bestanden die nog een getal hebben staan op een lijst in de test, een bestand per regel, en de test faalt ook op een bestand dat op de lijst staat en geen getal meer heeft.
  Zo kan de lijst alleen korter worden, en #480 en #481 halen er elk hun bestanden af.
  Dit besluit zet `tokens/layout.css`, `page.css`, `shortcuts.css`, `top-link.css` en `card.css` om, en in `card-share.css` de binnenruimte van het exemplaar van de kaart, omdat die gelijk moet zijn aan die van de kaart.
  Het hoofdstuk Ruimte in Storybook (Tokens/Ruimte) toont de stappen en zegt wanneer je welke kiest.
  De stijlen in stories en de ruimte van de pagina's van de site vallen erbuiten.
  Pixels voor de ruimte van een focusrand (5 px bij de snelkoppelingen) blijven staan: die horen bij de dikte van de rand.
- **Gevolg:** niets verschuift met meer dan 0,25 rem.
  Dit verschuift wel, per plek:
  - de ruimte naast het woordmerk is 0,5 rem in plaats van 0,75 rem, dus het schild hangt vanaf 74 rem buiten de kolom (was 74,5 rem);
  - de ruimte boven het logo in de header is 1 rem in plaats van 0,75 rem;
  - een snelkoppeling heeft 0,5 rem aan beide kanten in plaats van 0,625 rem;
  - de binnenruimte van een kaart is 1 rem rondom op een smal scherm (was 1 en 1,25 rem) en 1,5 rem rondom op een breed scherm (was 1,5 en 1,75 rem), en de ruimte voor het pijltje van een kop volgt de binnenruimte;
  - de ruimte tussen de kop van een kaart en een lijst is 1,5 rem in plaats van 1,25 rem;
  - een kop met een knop voor een afbeelding laat 2,5 rem vrij in plaats van 2,75 rem.
- **Alternatieven:** meer stappen, zoals acht of negen (meer keuze, en geen vaste keuze meer).
  Tokens naar waarde noemen, zoals `--hf-space-8` (zeggen niet waarvoor).
  Elke waarde naar de dichtstbijzijnde stap ronden (0,75 rem is dan 0,5 of 1 rem zonder reden).
  Alle onderdelen in één pull request omzetten (te groot om te reviewen; het is nu in drie issues verdeeld).
- **Later:** de omzetting is klaar: #480 en #481 hebben alle bestanden omgezet, de lijst in de test is weg en de test bewaakt ook de CSS van de documentatie, `docs/docs.css`.
  De ruimte onder de menubalk van de navigatie, een eigen maat van 7 pixels, is nu ook `s` (1 pixel meer), en haar custom property heet nu `--hf-navigation-space-end`, zodat de test hem bewaakt.
- **Later:** onder een kop en onder een grote bouwsteen staat sinds 31 oktober 2026 `--hf-space-l` en niet meer `s` of `m`; zie _Onder koppen en onder grote bouwstenen staat de grote ruimte_.
  De stappen en de keuze voor `m` blijven zoals ze zijn.
- **Later:** de 5 pixels bij de snelkoppelingen zijn geen ruimte voor de focusrand meer, want die staat nu binnen de link; zie _De focusrand in een menubalk staat binnen de link_ (30 december 2026).
  De ruimte zelf blijft.
- **Later:** bij de balken boven aan de pagina staat er een maat tussen de stappen: 7 pixels onder de lijn van het hoofdmenu (`s` min de lijn) en 6 pixels boven en onder de links in de lage balken; zie _De balken boven aan een pagina zijn in stappen van 4 pixels hoog_ (30 december 2026).
