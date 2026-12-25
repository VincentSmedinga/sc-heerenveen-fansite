# Het filter van het nieuwsarchief staat in een lichtblauwe kaart in de zijbalk

- **Datum:** 30 oktober 2026
- **Besluit:** op `/nieuws` staat het filter per bron in een kaart op een zacht vlak (`surface="soft"`) in de zijbalk, met de kop "Bronnen", en niet meer onder de kop van de pagina.
  De naam "Bronnen filteren" en de markering van de huidige bron blijven zoals ze waren.
  Zonder koppen is er geen filter en dus geen zijbalk.
  Op een smal scherm staat de zijbalk onder de lijst en de paginering.
- **Waarom:** het filter hoort bij de lijst en niet boven alles, en de pagina krijgt zo een zijbalk zoals `/podcasts` die heeft bij een gekozen podcast, met dezelfde kaart.
  De zijbalk staat in de bron na de hoofdkolom, en het designsysteem houdt de volgorde van de bron en van het scherm gelijk (geen `order`).
- **Nadeel:** op een telefoon moet de bezoeker voorbij de lijst en de paginering scrollen om een andere bron te kiezen.
  Een balk met een link naar het filter (`Page.Shortcuts`), of een zijbalk die op een smal scherm boven de lijst staat, lost dat op, maar vraagt iets van het designsysteem en is aan de projecteigenaar.
- **Alternatieven:** het filter boven de lijst laten (het was zo, en de zijbalk blijft dan leeg).
  Het filter twee keer op de pagina zetten, boven de lijst op een smal scherm en in de zijbalk op een breed scherm (een dubbele navigatie voor een schermlezer).
- **Later:** zie _Op `/nieuws` kies je bronnen met selectievakjes in een fieldset_: de kaart blijft, maar bevat een formulier met een `fieldset` en een `legend` "Bronnen" in plaats van de kop en de navigatie "Bronnen filteren".
- **Later:** zie _/nieuws heeft een hoofdkolom van 46 rem en een zijbalk van 16 rem_.
  De zijbalk met het filter is 16 rem breed en de lijst 46 rem.
- **Later:** zie _De openbare pagina's gebruiken het raster met benoemde gebieden_ (12 november 2026): het filter staat niet meer in een zijbalk naast de lijst maar in een sectie met een naam die in de bron vóór de lijst staat, zodat het op een telefoon boven de lijst staat en op een breed scherm in de tweede kolom.
  Het nadeel van deze beslissing (scrollen voorbij de lijst) vervalt.
- **Later:** de kaart met het filter is nu warm, want filteren hoort bij de site zelf (#2597; zie _Het vlak van een kaart volgt de kolom, en warm is alleen voor de site zelf_ in `designsysteem/`, 25 december 2026).
