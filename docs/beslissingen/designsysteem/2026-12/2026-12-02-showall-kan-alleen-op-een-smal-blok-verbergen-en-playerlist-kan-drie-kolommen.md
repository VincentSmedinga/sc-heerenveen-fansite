# `ShowAll` kan alleen op een smal blok verbergen, en `PlayerList` kan drie kolommen hebben

- **Datum:** 2 december 2026
- **Besluit:** `ShowAll` heeft `narrow`, en kent ook een `PlayerList` (#1825).
  Een `PlayerList` heeft `columns={3}`.
  - **`narrow`:** het blok is een container (`hf-show-all`), en de regels na de eerste `shown` zijn alleen verborgen, en de knop is alleen te zien, in een blok van minder dan 32rem.
    In een breder blok staan alle regels er en is er geen knop.
    De regel staat nog steeds in de `style` van het blok, onder `@media (scripting: enabled)`, nu met een `@container` eromheen.
    Zonder `narrow` doet het blok wat het deed.
  - **`PlayerList`:** `ShowAll` verbergt ook `.hf-player-list > li`.
    `columns={3}` zet de lijst vanaf 48rem van de lijst zelf in drie kolommen, waar twee kolommen vanaf 32rem blijft gelden, en een smal blok heeft er één.
- **Waarom:** het lijstje met hoofdtrainers van Seizoen voor seizoen heeft op een telefoon vijf regels en een knop nodig, en op een brede kaart in drie kolommen alle 18.
  Een knop die op een brede kaart niets verbergt, is geen knop.
  Drie kolommen zijn 18 regels in zes rijen, waar twee kolommen er negen hebben.
- **Alternatieven:** twee lijsten, een voor een telefoon en een voor een brede kaart (de tekst staat dan twee keer in de pagina, en een schermlezer hoort hem twee keer); een `DataTable` met een rij per hoofdtrainer (het lijstje is geen tabel, en er is geen kolom om op te sorteren); altijd alle 18 regels tonen (op een telefoon is dat een lange lijst onder een grafiek).
- **Later:** zie _`ShowAll` toont de eerste regels van een tabel of lijst, met een knop voor de rest_ (26 november 2026): wat daar staat, blijft gelden zonder `narrow`.
- **Later:** zie _`ShowAll` kent ook een `List` met lijnen, alleen als direct kind_ (14 december 2026, #2099).
- **Later:** zie _Op papier staan uitklappers en ingekorte lijsten open_ (14 december 2026, #2110): de `style` geldt alleen voor het scherm (`@media screen and (scripting: enabled)`).
