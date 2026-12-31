# Zonder JavaScript blijft de bovenste rij van de header niet staan

- **Datum:** 30 december 2026
- **Besluit:** zonder JavaScript scrolt de bovenste rij weg met de rest van de header, op elke breedte en tekstgrootte (#2893).
  De balk "Op deze pagina" en de balk in formulieren van Beheer staan dan bovenaan het venster.
  De CSS doet dit met `@media (scripting: none)`.
  Dit is een besluit van de projecteigenaar.
- **Waarom:** zonder script is de rij niet te meten, en bij grote tekst verbergt ze de balk eronder.
- **Nadeel:** ook met gewone tekst heeft wie zonder JavaScript kijkt de rij na het scrollen niet meer in beeld.
- **Alternatieven:** de geschatte hoogte van de rij in CSS verbeteren; niets doen.
