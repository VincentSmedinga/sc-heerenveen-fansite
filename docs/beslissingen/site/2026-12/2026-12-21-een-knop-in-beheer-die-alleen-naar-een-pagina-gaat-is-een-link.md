# Een knop in Beheer die alleen naar een pagina gaat, is een link

- **Datum:** 21 december 2026
- **Besluit:** een knop in Beheer die alleen naar een pagina gaat, is een link (#2316).
  Staat hij in een kaart, dan is hij een link in de blauwe balk onderaan (`Card.Strip` met `tone="blue"`); staat hij niet in een kaart, dan is hij een gewone `Link`.
  - **In een balk:** de stap van de kaart Aan de beurt, onder de regel "Daarna", en "Wedstrijd afgelopen" op het verslag en op het scherm Bijhouden.
  - **Gewone link:** "Nieuw artikel", "Nieuw account" en "Nieuwe quiz", op een eigen regel onder de inleiding.
    `Link` krijgt daarvoor het pictogram `plus`, vóór de tekst, zoals `envelope`; het pictogram is voor een schermlezer verborgen.
  - **Wat een knop blijft:** een formulier met een veld of een keuze dat met GET naar een pagina gaat, is een zoekopdracht of een filter: het zoeken, de keuzelijsten om twee clubs, spelers of scheidsrechters samen te voegen, de seizoenkiezer en "Toon" op de stand van Foarsizzing.
  - De foutpagina (`ServerError.tsx`) heeft al gewone links en blijft zoals hij is.
- **Waarom:** zie _Een knop die alleen naar een pagina gaat, is een link in een balk onderaan de kaart_ in `designsysteem/`: een actie die navigeert is een link, en `Button` krijgt geen `href` (#1992).
  Zo geldt in Beheer dezelfde regel als op de rest van de site.
- **Alternatieven:** de knoppen in Beheer laten staan, omdat Beheer maar voor een paar redacteuren is (dan zijn er twee regels in één site); de plus laten vallen.
- **Later:** 2 januari 2027: een link in een kaart staat niet meer in een blauwe balk maar is een kaartlink (#3083); zie _Beheer heeft geen balk onder aan een kaart, maar kaartlinks_.
