# Beheer staat al bij de eerste weergave in het menu

- **Datum:** 29 december 2026
- **Besluit:** de browser leest het teken van de redacteur vóór de eerste weergave, en de HTML heeft voor iedereen een verborgen item Beheer (#2933).
  - `public/theme.js` zet `data-hf-reveal` op het element `html` als het teken er is, en `SiteNavigation` houdt dat bij na inloggen en uitloggen.
  - `Navigation` krijgt `reveal`, en een onderdeel `restricted`.
    Zolang de browser niet weet wie kijkt, staat de balk met subpagina's twee keer in de HTML: in zijn onderdeel en na de rij.
    De CSS toont er één: zonder het kenmerk het menu zonder rij, mét het kenmerk het menu dat schuift.
    Na het laden staat er nog één.
- **Waarom:** een redacteur zag het menu op elke pagina verspringen.
  Voor bezoekers blijven de volgorde van het toetsenbord en de schermlezer zoals die was.
  Een verborgen koppeling verraadt niets: het adres is bekend en het beheer vraagt om inloggen.
- **Nadeel:** op een pagina met een balk staat die balk bij het laden twee keer in de HTML.
- **Alternatieven:** het menu pas na het laden aanpassen, zoals eerst.
  Een cookie waarmee de server weet wie ingelogd is: dan is elke pagina anders per bezoeker.
  De balk voor iedereen na de rij zetten: dan verandert voor bezoekers de volgorde van het toetsenbord.
