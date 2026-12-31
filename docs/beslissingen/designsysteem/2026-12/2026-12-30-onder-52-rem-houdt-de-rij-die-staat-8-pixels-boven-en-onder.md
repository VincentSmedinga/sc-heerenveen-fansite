# Onder 52 rem houdt de rij 8 pixels boven en onder, ook bovenaan de pagina

- **Datum:** 30 december 2026
- **Besluit:** onder 52 rem breed staat boven en onder de bovenste rij van de header 8 pixels, bovenaan de pagina en bij het scrollen (#2959).
  De header plakt aan de bovenkant van het venster, dus de rij staat stil vanaf de eerste pixel.
  Is de strook voor de statusbalk hoger dan 8 pixels, dan komt de rij daar direct onder.
  De CSS rekent onder 52 rem met het schild als dat hoger is dan de knoppen, zodat de balken ook zonder JavaScript direct onder de rij staan.
  Vanaf 52 rem verandert er niets.
- **Waarom:** de rij kan alleen stilstaan als ze bovenaan net zoveel ruimte boven zich heeft als wanneer ze blijft staan.
  Met 8 pixels staat ze in het midden, net als vanaf 52 rem.
- **Alternatieven:** de 16 pixels boven de rij houden (bovenaan verandert niets, maar de staande rij wordt 64 pixels hoog, met 16 pixels boven en 4 onder); 4 pixels boven en onder (de staande rij blijft zoals nu, maar bovenaan staat de header krap tegen de rand).
- **Later:** zonder JavaScript blijft de rij niet meer staan, zie _Zonder JavaScript blijft de bovenste rij van de header niet staan_ (30 december 2026).
