# De onderdelen van een pagina hebben een punt: `Page.Header`, `Page.Body` en `Page.Footer`

- **Datum:** 22 oktober 2026
- **Besluit:** de header, de inhoud en de footer van een pagina zijn eigenschappen van `Page`, met een punt in de naam, net als `List.Item`.
  De regel voor een punt wordt breder: een onderdeel dat bij één oudercomponent hoort, krijgt een punt, ook als het element buiten die ouder wel geldig is.
  De rollen blijven die van NL Design System; alleen de schrijfwijze verandert.
  Het package geeft `PageHeader`, `PageBody` en `PageFooter` niet meer als losse componenten.
- **Waarom:** één schrijfwijze voor de onderdelen van een component.
  Je importeert alleen `Page`, en de naam zegt waar het onderdeel hoort.
- **Alternatieven:** de losse namen van NL Design System houden, zoals de beslissing _De namen van de paginacomponenten volgen NL Design System_ koos.
  Die delen de woorden met de ontwerpsystemen van de overheid, en een `header`, `main` of `footer` is ook buiten een pagina geldige HTML.
- **Later:** zie _Page.Body is het raster, met een hoofdkolom en een zijbalk_.
  `Page.Body` is nu altijd een `div` met de onderdelen `Page.Main`, `Page.Sidebar` en `Page.Cell`; de `main` is `Page.Main`.
