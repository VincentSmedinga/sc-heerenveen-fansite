# De rij die staat werkt met CSS en een klein script

- **Datum:** 30 december 2026
- **Besluit:** de rij is `position: sticky` en krimpt met een scroll-gestuurde animatie van CSS, met transforms, zodat de hoogte van de pagina niet verandert (#2936).
  Een klein script bij `Page.Header` meet hoe ver de rij reikt en zet dat in `--hf-page-header-stuck`, waar de balken en `scroll-padding` onder plakken.
  In een browser zonder scroll-gestuurde animaties zet het ook de grootte.
  Zonder JavaScript staat de rij op de vaste hoogte uit de CSS, en blijft het logo in zulke browsers groot.
  Met minder beweging wisselt de grootte in één stap na 16 pixels scrollen.
- **Waarom:** een woordmerk op twee regels maakt de rij hoger dan CSS vooraf weet, en niet elke huidige browser heeft scroll-gestuurde animaties.
- **Niet gedaan:** een link in de balk "Op deze pagina" die de focus krijgt, kan de pagina verschuiven.
  Dat doet Chrome ook zonder de rij, dus het is niet aangepast.
- **Alternatieven:** alleen CSS met een vaste hoogte (de balk overlapt dan bij een woordmerk op twee regels); alleen een script (dan staat er zonder JavaScript niets vast).
- **Later:** zonder JavaScript blijft de rij niet meer staan, zie _Zonder JavaScript blijft de bovenste rij van de header niet staan_ (30 december 2026).
