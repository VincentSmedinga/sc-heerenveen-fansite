# Het hoofdmenu is 16 tot 18 pixels en wordt vetter, de huidige pagina nog vetter

- **Datum:** 27 oktober 2026
- **Besluit:** de links in het hoofdmenu van de kop zijn 16 pixels op 320 pixels breed en 18 pixels vanaf 900 pixels (`clamp(1rem, 0.93rem + 0.34vw, 1.125rem)`), op gewicht 600.
  De huidige pagina staat op gewicht 800 en heeft zijn rode streep.
  Het menu in de footer en elders blijft zoals het was.
- **Waarom:** 20 pixels is te groot.
  Onder het menu komt een submenu (#363) en op een telefoon is de maat gelijk, dus het gewicht moet het niveau tonen.
  Een zwaardere huidige pagina is beter te zien dan alleen een streep.
- **Alternatieven:** een kleiner submenu (15 pixels) en gewicht 500 voor beide; dat is leesbaar maar laat het gewicht gelijk.
  Maat en gewicht tegelijk veranderen, wat het submenu op blauw te zwak maakt.
- **Later:** vervangt de maat en het gewicht van _Het hoofdmenu staat in een eigen rij onder de sitenaam_ (27 oktober 2026): niet 500 en 16 tot 20 pixels, maar 600 en 16 tot 18 pixels, en de huidige pagina niet alleen met de rode streep maar ook op gewicht 800.
  De rij, de kleur, de streep en de ruimte blijven.
- **Later:** zie _Eén stel regels voor het gewicht van letters, met tokens die een bedoeling uitdrukken_ (28 oktober 2026): de gewichten 600 en 800 blijven, maar staan nu in `--hf-menu-font-weight` en `--hf-menu-current-font-weight`.
