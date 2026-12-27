# Kaarten naast elkaar zijn samen de huidige plek in de balk

- **Datum:** 27 december 2026
- **Besluit:** staat de balk op elke breedte, dan krijgen de links van alle kaarten met hun kop op de hoogte van de huidige de rode streep (#2745).
  Een schermlezer hoort er één als huidige plek (`aria-current="location"`): de link die je koos, en anders de eerste van de rij.
  De andere links hebben `data-hf-shortcuts-current`, met dezelfde opmaak.
  De rij schuift zo dat de eerste gemarkeerde link vooraan staat.
  Op de andere pagina's met de balk verandert niets.
- **Waarom:** de koppen van kaarten naast elkaar komen tegelijk voorbij, dus één streep wijst meestal de verkeerde kaart aan.
  `aria-current` hoort op één element van een groep.
- **Alternatieven:** geen streep op een breed scherm; alleen de eerste van de rij.
