# `ShowAll` toont de eerste regels van een tabel of lijst, met een knop voor de rest

- **Datum:** 26 november 2026
- **Besluit:** het designsysteem krijgt `ShowAll` (#1690): een blok om een `DataTable`, een `TopScorersTable` of een `PredictionList` heen, met `shown`, `total` en de tekst van de knop.
  De knop staat onder de lijst en haar legenda, wisselt tussen "Toon alle …" en "Toon minder", zegt met `aria-expanded` of de lijst open is en houdt de focus.
  Na "Toon minder" schuift de knop in beeld (`scrollIntoView` met `nearest`).
  - **Zonder JavaScript** staan alle regels er en is er geen knop: de server stuurt alles, en CSS toont de knop alleen bij `@media (scripting: enabled)`.
  - **Met JavaScript** verbergt een `style` in het blok de regels na de eerste `shown`, ook onder `@media (scripting: enabled)`, dus al bij de eerste weergave.
    Het aantal verschilt per kaart, en bij de topscorers per telling, dus de regel staat bij het blok en niet in een vaste stylesheet.
    De CSP van de site staat een inline stijl toe.
  - **Sorteren:** `nth-child` telt de regels zoals ze nu staan, dus een tabel die sorteert toont gesloten de eerste regels van die volgorde.
- **Waarom:** vijf kaarten met drie soorten lijsten gebruiken hetzelfde patroon, en niets is onbereikbaar of verspringt.
- **Nadeel:** zonder JavaScript is de kaart lang.
  Laadt het script niet terwijl JavaScript aanstaat, dan blijven de regels verborgen en doet de knop niets.
  Zoeken in de pagina vindt verborgen regels niet.
- **Alternatieven:** een link met `?alle=1` (herlaadt de pagina); een selectievakje met `:has()` (een schermlezer hoort geen knop); verbergen pas als het script draait, zoals `DataTable.More` (de lange lijst klapt na het laden dicht); een optie op elke tabel en lijst (drie keer gebouwd); een knop die na de klik verdwijnt en de focus verplaatst (meer code en niet te sluiten); vaste CSS-regels per aantal.
- **Later:** zie _`ShowAll` kan alleen op een smal blok verbergen, en `PlayerList` kan drie kolommen hebben_ (2 december 2026, #1825): `narrow` verbergt de regels alleen in een blok van minder dan 32rem, en het blok kent ook een `PlayerList`.
- **Later:** zie _Op papier staan uitklappers en ingekorte lijsten open_ (14 december 2026, #2110): de `style` geldt alleen voor het scherm (`@media screen and (scripting: enabled)`).
- **Later:** zie _`ShowAll` kan een zin tonen zolang hij dicht is_ (26 december 2026, #2653).
- **Later:** zie _`ShowAll` kent ook een `BarList` en een `DescriptionList`, en wat pas na de lijst komt_ (29 december 2026, #2925).
