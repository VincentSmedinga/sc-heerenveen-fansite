# De namen van de paginacomponenten volgen NL Design System

- **Datum:** 22 oktober 2026
- **Besluit:** de componenten heten `Root` (de `html`), `Body` (de `body`), `Page`, `PageHeader`, `PageBody` en `PageFooter`.
  Dat zijn de namen en de rolverdeling uit de discussies van NL Design System.
  Root is de `html`, Body de `body` en Page Body het deel tussen header en footer.
- **Waarom:** we delen zo de woorden met de ontwerpsystemen van de Nederlandse overheid.
  Een `Body` die de `body` is, botst niet met een `PageBody` die de `main` bevat.
  Het is ook de plek waar de `head` apart blijft: Next.js beheert die, en een eventuele `Head` komt als eigen component naast `Body`.
- **Alternatieven:** eigen namen, zoals `Document`, `Header`, `Body` en `Footer`.
  Dat zijn minder componenten, maar `Document` moet dan zowel `html` als `body` maken, en `Body` zou dan iets anders betekenen dan de `body`.
- **Later:** zie _De onderdelen van een pagina hebben een punt: `Page.Header`, `Page.Body` en `Page.Footer`_.
  De rollen blijven die van NL Design System; alleen de schrijfwijze is veranderd.
