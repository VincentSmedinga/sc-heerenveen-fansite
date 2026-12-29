# Tussen twee kaarten staat overal de extra grote ruimte, onder en naast elkaar

- **Datum:** 29 december 2026
- **Besluit:** tussen twee kaarten staat altijd `--hf-space-xl`, de ruimte van het raster: 2 rem op de site (#2901).
  Dat geldt ook als ze samen in één cel staan, voor een rij of groep van kaarten, voor de doorzichtige kaart en voor de kleine kerngetallen.
  De ruimte binnen een kaart verandert niet, ook niet tussen delen van een kaart die zelf een kaart zijn.
  In het beheer is het dezelfde stap, die daar door de compacte dichtheid 1,5 rem is.
- **Hoe:** `utilities/flow.css` geeft een kaart met een kaart eronder de extra grote ruimte, buiten een kaart.
  De onderdelen die een rij, raster of groep van kaarten zijn, staan daar in een lijst.
  `CardColumns` met `row` en `KeyFigures` met `compact` houden de ruimte van het raster.
  Vier kleine kerngetallen staan daarom pas vanaf 32 rem op één rij, en anders twee aan twee.
- **Waarom:** een voorspelbaar ritme, en 2 rem is al de ruimte van het raster.
- **Nadeel:** pagina's worden op een telefoon wat langer.
- **Alternatieven:** overal 3 rem (veel langer en elke pagina verandert); op de pagina van een wedstrijd 1 rem (anders dan de rest van de site); alleen Fan ’e tribune verplaatsen (dan blijven de twee maten elders op de pagina); in het beheer precies 2 rem (dan staan de kaarten daar verder uit elkaar dan de kolommen van het raster).
