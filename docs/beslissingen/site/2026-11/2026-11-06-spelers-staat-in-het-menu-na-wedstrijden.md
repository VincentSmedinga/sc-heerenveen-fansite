# Spelers staat in het menu na Wedstrijden

- **Datum:** 6 november 2026
- **Besluit:** de volgorde is Nieuws, Wedstrijden, (Statistieken), Spelers, Forum.
  Spelers is een onderdeel van het hoofdmenu op `/spelers`, huidig (`aria-current="page"`) op elk adres eronder, zonder balk eronder.
  `/statistieken/spelers`, `/statistieken/spelers/<seizoen>` en `/statistieken/spelers/kies` bestaan niet meer, zonder omleiding.
  - **De code:** de map `app/spelers` (de pagina's en de route van de kiezer) en het slot `@shortcuts/spelers` zijn met `git mv` verhuisd.
    Het slot `@subnav` heeft geen route voor Spelers meer, en `statisticsBar.tsx` kent alleen Tegenstanders.
    `playersPath` is `/spelers`; de balk "Op deze pagina" van Spelers blijft Selectie, Doelpuntenmakers en Bijzondere doelpunten.
  - **Het adres is gereserveerd:** `spelers` staat in `reservedSlugs`, zodat een artikel dat adres niet kan nemen.
- **Waarom:** het eindbeeld is Nieuws, Wedstrijden, Spelers, Forum, en Spelers hoort bij de wedstrijden eerder dan bij het nieuws.
  De site is nog niet openbaar, dus er zijn geen links om te bewaren.
- **Alternatieven:** Spelers vóór Wedstrijden.
  Omleidingen met 308 van de oude adressen (nu niet nodig).
- **Later:** het onderdeel Statistieken tussen haakjes is sinds #771 weg: de volgorde is Nieuws, Wedstrijden, Spelers, Forum (zie _Cijfers staat in de balk van Wedstrijden, en Statistieken is geen onderdeel meer_).
