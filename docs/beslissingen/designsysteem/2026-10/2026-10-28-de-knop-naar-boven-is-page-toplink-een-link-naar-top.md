# De knop naar boven is `Page.TopLink`, een link naar `#top`

- **Datum:** 28 oktober 2026
- **Besluit:** het onderdeel heet `Page.TopLink` en is een gewone `a` met `href="#top"`.
  De prop `label` is verplicht en is de naam voor schermlezers ("Naar boven"); er is geen zichtbare tekst.
  Het adres kan niet worden veranderd, want de knop is er om naar de bovenkant van het document te gaan.
  Het pictogram is een nieuwe pijl omhoog (`arrow-up`) in `Icon`, met dezelfde lijn als de andere pijlen.
  Het onderdeel heeft geen status en blijft daarom een servercomponent.
- **Waarom:** het is een eigenschap van `Page`, net als `Page.Footer` waar het in staat.
  "Link" en niet "button", want de knop navigeert en is een `a`.
  `#top` is de bovenkant van het document, ook als er geen element met dat id is, dus de pagina hoeft geen anker te dragen.
  Een schermlezer hoort "Naar boven, link", zoals bij elke andere link.
  Het werkt zonder JavaScript.
  De Next.js-router onderschept een gewone `a` met een anker niet.
  Het vloeiende scrollen van `root.css` blijft dus gelden, en "minder beweging" ook.
- **Alternatieven:** `Page.TopButton` (het is geen knop); een anker op `.hf-page` met een eigen id (een extra id dat elke pagina moet dragen); `window.scrollTo` in een klik (JavaScript, en dan werkt het niet zonder).
