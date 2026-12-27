# De balk van Spelers houdt het seizoen en de keuze vast waar de volgende pagina ze heeft

- **Datum:** 2 december 2026
- **Besluit:** de balk van Spelers heeft vijf links: Doelpunten, Speeltijd, Historie, Overzicht en Zoeken (#1890).
  Een link neemt het seizoen en de keuze van competitie mee naar een pagina die ze heeft.
  Een pagina zonder "Alle seizoenen" krijgt dan het lopende seizoen, en vanaf alle seizoenen (Historie en `/spelers/doelpunten/alle`) gaat Doelpunten naar alle seizoenen.
  - **Wat meereist:** Doelpunten en Speeltijd krijgen het seizoen en de keuze van competitie; Historie, Overzicht en Zoeken krijgen geen van beide.
  - **Waar de balk staat:** zoals die van Wedstrijden, in het slot `@subnav`, getekend op de server, omdat alleen een pagina of een slot `?competitie=` kan lezen.
    Hij heeft geen eigen `nav`, maar staat in Hoofdmenu, met `aria-current` op de huidige link en alleen het thema als linktekst.
  - **Het menu:** het item Spelers houdt het seizoen vast op `/spelers/doelpunten/<seizoen>` en `/spelers/speeltijd/<seizoen>`, zoals op `/spelers/<seizoen>`.
- **Waarom:** wie van Doelpunten naar Speeltijd gaat, wil hetzelfde seizoen zien, zoals de balk van Wedstrijden ook doet.
- **Alternatieven:** elke link naar het lopende seizoen, zonder keuze; een balk "Op deze pagina:" met links naar de kaarten, zoals Cijfers had.
- **Later:** zie _Historie onder Spelers heet Selecties_ (26 december 2026): de link Historie in de balk heet Selecties.
- **Later:** zie _De records van spelers over alle seizoenen krijgen een eigen pagina_ (27 december 2026): de balk heeft er een link Records bij.
