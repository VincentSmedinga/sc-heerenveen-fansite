# De twee ronde knoppen in de header staan tegen elkaar

- **Datum:** 30 november 2026
- **Besluit:** tussen twee ronde knoppen in de header zit geen ruimte (#1753).
  Tussen het logo en de eerste knop blijft 0,5 rem.
- **Waarom:** elke knop heeft zelf al ruimte om zijn pictogram: 44 pixels om een pictogram van 26 pixels.
  De naam van de site krijgt 8 pixels meer.
  Met de knop voor je account staat hij daardoor al vanaf 377 pixels op één regel, in plaats van vanaf 427 pixels.
  De header is nu op elke breedte onder 480 pixels 64 pixels hoog, ook zolang het lettertype niet geladen is.
- **Alternatieven:** 0,5 rem tussen de knoppen houden (de header hangt dan van 427 tot en met 434 pixels van het lettertype af); ook de ruimte voor de eerste knop weghalen (de naam staat dan al vanaf 355 pixels op één regel, maar vlak tegen de knop).
