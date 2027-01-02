# De stap op de kaart Aan de beurt is een link met een pijl, geen knop

- **Datum:** 7 december 2026
- **Besluit:** de stap op de kaart Aan de beurt is een `Link` met een pijl (`icon="arrow-right"`), op een eigen regel, en geen `Button` (#1992).
  Zijn naam voor een schermlezer bevat de wedstrijd ("Verslag maken: sc Heerenveen - SC Cambuur"), met de wedstrijd in tekst die alleen een schermlezer leest.
  Het designsysteem verandert niet: een `Button` blijft een `<button>` en krijgt geen `href`.
- **Waarom:** de stap gaat naar een andere pagina, en het designsysteem mengt links en knoppen niet.
  Een link met een pijl is daar al de vorm voor, zoals "Naar het verslag" op het scherm Bijhouden.
- **Alternatieven:** `Button` een `href` geven, zodat hij een link wordt die eruitziet als een knop (een wijziging in het designsysteem); een klein formulier met een knop die de pagina opent (voor een schermlezer een knop, geen link).
- **Later:** sinds 21 december 2026 mag de link in een balk onderaan de kaart staan (`Card.Strip`) en blijft hij een link, nooit een knop (#2314); zie _Een knop die alleen naar een pagina gaat, is een link in een balk onderaan de kaart_ in `designsysteem/`.
- **Later:** 2 januari 2027: de stap is een kaartlink (`CardLink`) onder in de kaart, zonder balk; de wedstrijd staat in zijn `aria-label` (#3083).
