# Een lege Notice neemt geen ruimte in de flow

- **Datum:** 21 december 2026
- **Besluit:** een `Notice` zonder tekst krijgt in een flowcontainer geen ruimte onder zich, en het kind erboven krijgt er geen als de melding het laatste kind is (`flow.css`).
- **Waarom:** een lege melding laat niets zien, maar de flow gaf haar toch de ruimte van elk kind.
  Daardoor stond er een gat onder een kop of onderaan een kaart, op elke pagina met een melding die pas na een actie vol raakt.
- **Alternatieven:** de ruimte in `notice.css` weghalen (de laag `hf.flow` komt later en wint); de pagina's de melding alleen laten renderen als er tekst is (een schermlezer leest dan niets, want een status moet al op de pagina staan).
