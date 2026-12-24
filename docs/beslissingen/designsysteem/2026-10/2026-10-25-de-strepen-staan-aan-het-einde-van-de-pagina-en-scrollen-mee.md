# De strepen staan aan het einde van de pagina en scrollen mee

- **Datum:** 25 oktober 2026
- **Besluit:** de strepen van de Friese vlag staan aan het einde van de pagina en scrollen met de pagina mee, over de footer en erboven; ze staan niet vast aan de onderkant van het scherm.
- **Waarom:** de projecteigenaar vindt het prettiger voor het oog als de strepen met de pagina meescrollen, in plaats van dat de kaarten er voorlangs scrollen, en het laat zien dat je het einde van de pagina bereikt.
  Daarnaast is de hoogte zo een percentage van de footer ("2 tot 3 keer zo hoog") en volgt hij de footer op een telefoon, zonder JavaScript en zonder vaste maat.
  Alleen de tekst bij de footer ligt over de strepen, niet elke tekst die voorbijscrolt, dus het contrast hoeft alleen daar te kloppen.
- **Alternatieven:** vast aan de onderkant van het scherm (`position: fixed`; altijd zichtbaar, maar de hoogte is dan een vaste maat, tekst scrolt over de strepen heen en een vast element onderaan een iPhone gedraagt zich lastig met de werkbalk van Safari); strepen als achtergrond van de hele pagina (geen duidelijke "hoogte van de footer" en ze zijn dan overal te zien).
