# `List across="three"` zet drie items naast elkaar of alle onder elkaar

- **Datum:** 29 december 2026
- **Besluit:** `List` krijgt `across="three"`: drie items naast elkaar vanaf een lijst van 29 rem, de ruimte in een kaart van ongeveer 32 rem, en anders onder elkaar (#2892).
  De stukjes in Fan ’e tribune gebruiken het.
  Voor de link en de regel eronder is er `Card.Row`: op één regel als daar ruimte voor is.
- **Waarom:** `across` zet pas drie items naast elkaar vanaf ongeveer 39 rem, en daaronder twee en één.
  De kolom van een speler is smaller, en het issue vraagt drie naast elkaar vanaf ongeveer 32 rem.
- **Alternatieven:** de grens van `across` verlagen (dat verandert `GradeList` ook); `CardColumns`, dat van de stukjes geen lijst meer maakt; een containervraag op de kaart, die alleen werkt waar een kaart een container is.
  Voor de regel onderaan: een `div` met een eigen klasse in de site (de site gebruikt alleen onderdelen van het designsysteem).
