# Op een zoekpagina is wat filters of een zoekveld bevat warm

- **Datum:** 14 november 2026
- **Besluit:** op een zoekpagina is wat filters of een zoekveld bevat warm, en zijn de andere kaarten wit, zacht of sterk, nooit warm (#1250).
  De rijen van `FilterList` hebben zelf het warme vlak, met de lijnen van het warme vlak voor de rand en de pijl, zonder kaart eromheen.
  De kaart met het zoekveld op `/spelers/zoeken` en `/nieuws/zoeken` is warm, ook met resultaten.
  De pagina van `Card` in Storybook zegt het in één alinea.
- **Waarom:** de bezoeker ziet op elke zoekpagina op dezelfde manier wat hij kan instellen en wat het resultaat is.
- **Alternatieven:** de filters in één warme kaart zetten, wat een extra laag om de rijen geeft; alleen wit en zacht toestaan voor de andere kaarten, wat sterk uitsluit zonder reden; de regel alleen in de code vastleggen.
- **Later:** de kaart met het zoekveld was zacht zonder resultaten en wit met resultaten; dat geldt niet meer.
- **Later:** zie _Het vlak van een kaart volgt de kolom, en warm is alleen voor een melding_ (25 december 2026): voor een nieuwe of gewijzigde zoekpagina volgt ook deze kaart de kolom.
  De bestaande kaarten met filters of een zoekveld blijven warm tot ze veranderen.
