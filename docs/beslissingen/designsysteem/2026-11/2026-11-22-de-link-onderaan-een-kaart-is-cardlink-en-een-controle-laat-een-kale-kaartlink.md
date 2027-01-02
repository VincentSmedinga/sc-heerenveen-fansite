# De link onderaan een kaart is `CardLink`, en een controle laat een kale kaartlink niet terugkomen

- **Datum:** 22 november 2026
- **Besluit:** de link die alleen op een regel onderaan een kaart (of onderaan een blok in een kaart) staat, is een eigen onderdeel, `CardLink` (#1560), dat het pictogram zelf kiest.
  - Een adres dat met `http://` of `https://` begint, verlaat de site en krijgt `external-link`; elk ander adres, ook een pad op onze eigen site, krijgt `arrow-right`.
    Er is geen eigenschap om het pictogram weg te laten of te veranderen, zodat een kaart het niet kan vergeten.
  - Het pictogram is versiering: het is voor schermlezers verborgen en de link heet door zijn tekst.
    Een externe kaartlink zegt dat ook in tekst, met een verborgen " (externe site)" achter zijn naam, zodat een fan met een schermlezer weet dat hij de site verlaat.
    Het pictogram blijft bij het laatste woord van de tekst, zoals bij `Link`.
  - Een link in een lopende zin, een link terug (`arrow-left`), een link in de navigatie en een link in een formulier (zoals Annuleren) zijn geen kaartlink en blijven een `Link`.
    Dat geldt ook voor de links met een verborgen tekst in hun naam, zoals "Wijzigen" en "Bekijken" bij de gegevens van een fan, en de links in het beheer die geen kaart afsluiten.
  - Een test, `apps/site/src/card-links.test.ts`, laat een `<Link>` zonder `icon` die het enige in een `<Text>` onderaan een `Card` is falen, met een melding die `CardLink` noemt.
    Hij leest de code van de site en van het designsysteem.
- **Waarom:** een eigenschap die je moet onthouden werd op de helft van de kaarten vergeten: dezelfde soort link had op de ene kaart een pijltje en op de andere niet.
  Een afspraak zonder controle werd al vergeten.
- **Alternatieven:** `Link` altijd een pictogram geven (raakt elke link in de tekst en de navigatie); een regel in de README zonder controle (de oude toestand); de keuze van het pictogram uitsluitend aan de aanroeper laten.
- **Later:** zie _Elke link naar een andere site toont het pictogram voor een externe link_ in `redactie/`: voor een kaartlink leidt `CardLink` het pictogram wel af uit het adres.
- **Later:** sinds 30 november 2026 krijgt een pad op onze site dat op `/zoeken` eindigt het vergrootglas `search` in plaats van `arrow-right` (#1763); zie _Een zoeklink onder een kaart heet "Alle … wedstrijden …" en staat onderaan_ in `site/`.
- **Later:** sinds 30 november 2026 is het vergrootglas gespiegeld, met de steel linksonder en de lens rechtsboven, op verzoek van de projecteigenaar (#1805).
- **Later:** sinds 21 december 2026 is de balk (`Card.Strip`) de vorm voor een link die een stap vraagt, onderaan een kaart (#2314); `CardLink` blijft de link zelf en krijgt `icon="arrow-left"` voor een link terug, die dan voor de tekst staat; zie _Een knop die alleen naar een pagina gaat, is een link in een balk onderaan de kaart_.
- **Later:** zie _Een link naar een kaart komt op die kaart uit en zegt wat je daar vindt_ (25 december 2026, #2588): de controle vindt ook een `Link` die rechtstreeks in een `Card` staat, ook met een pictogram, behalve een link terug.
- **Later:** 2 januari 2027: in Beheer is de kaartlink zonder balk de vorm, ook voor een stap (#3083); zie _Beheer heeft geen balk onder aan een kaart, maar kaartlinks_ in `site/`.
