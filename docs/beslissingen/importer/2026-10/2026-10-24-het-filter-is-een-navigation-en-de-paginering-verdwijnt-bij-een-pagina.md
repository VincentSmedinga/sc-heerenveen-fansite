# Het filter is een Navigation, en de paginering verdwijnt bij één pagina

- **Datum:** 24 oktober 2026
- **Besluit:** `Filter` in het designsysteem is een `Navigation` met een klasse van zichzelf, dus een `nav` met een naam, een lijst met links en `aria-current="page"` op de keuze.
  `Pagination` heeft "Vorige", "Pagina 2 van 9" en "Volgende", en laat een link weg waar geen pagina is.
  De pagina `/podcasts` toont de paginering alleen als er meer dan één pagina is.
- **Waarom:** een filter van links heeft dezelfde onderdelen als een menu: dezelfde 44 pixels hoge links, hetzelfde teken voor de huidige keuze en dezelfde naam voor schermlezers.
  Een tweede component zou dat nabouwen.
  "Pagina 1 van 1" zonder een link zegt een bezoeker niets.
- **Alternatieven:** een eigen component met een eigen lijst; dat is dubbel werk.
  Of een `Select` voor de podcasts; dat vraagt JavaScript of een knop om te verzenden.
- **Later:** zie _Op `/podcasts` kies je podcasts met selectievakjes in een fieldset_: `/podcasts` gebruikt `Filter` niet meer.
  Het component blijft in het designsysteem, maar geen enkele pagina gebruikt het nu.
  De paginering blijft zoals ze was.
