# Beheer heeft geen balk onder aan een kaart, maar kaartlinks

- **Datum:** 2 januari 2027
- **Besluit:** geen kaart in Beheer heeft een balk (`Card.Strip`).
  Een link onder aan een kaart is een kaartlink (`CardLink`), op een eigen regel met zijn pictogram; twee links staan onder elkaar (#3083).
  Een test (`apps/site/src/beheer/card-strips.test.ts`) faalt als een scherm van Beheer de balk gebruikt.
  De openbare pagina's en Fans houden de balk.
- **Waarom:** Beheer is voor een paar mensen, en de balk geeft daar te veel nadruk aan een gewone stap.
  Een actie die naar een pagina gaat, blijft een link.
- **Alternatieven:** dezelfde regel als op de openbare site.
- **Gevolg:** dit vervangt voor Beheer _Een knop in Beheer die alleen naar een pagina gaat, is een link_ en _Een knop die alleen naar een pagina gaat, is een link in een balk onderaan de kaart_.
