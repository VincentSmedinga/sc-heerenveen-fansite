# De geopende wedstrijden in de kaart Vorm zijn korte regels met de dag erachter

- **Datum:** 30 december 2026
- **Besluit:** elke wedstrijd in een geopende rij van `FormTable` is een `ShortMatch`, verteld voor de club van de rij, met de dag er klein en grijs achter (#2979).
  - De regels vormen een `List` met `lines`: een dunne lijn tussen twee wedstrijden, geen lijn boven de eerste.
  - De dag staat buiten de link en gaat als geheel naar de volgende regel als hij niet past.
    Bij een link hoort een schermlezer de dag als eind van haar naam, en de zichtbare dag is dan voor hem verborgen.
  - De eigenschap `club` van `Match` vervalt: de kaart Vorm was haar enige gebruik.
- **Waarom:** vijf wedstrijden zijn zo in één blik te zien, en de naam van de club van de rij hoeft niet herhaald te worden.
- **Alternatieven:** de hele regel van een wedstrijd (`Match`) houden; die met minder ruimte tonen.
