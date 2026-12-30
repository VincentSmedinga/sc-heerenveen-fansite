# Het hoofdmenu toont Beheer voor wie ingelogd is, met een teken in `localStorage`

- **Datum:** 2 november 2026
- **Besluit:** de browser van wie in het beheer komt met een geldige sessie, bewaart een teken in `localStorage`, onder de sleutel `fansite-beheer` met de waarde `1`.
  Het hoofdmenu (`SiteNavigation`) leest het teken en toont dan voor Forum het item Beheer.
  Het laatste item van het menu staat rechts, dus zo blijft Forum waar het stond.
  - **Zetten en weghalen:** `app/beheer/layout.tsx` controleert de sessie op de server (`sessionToken` en `findSession`) en geeft het antwoord aan `AdminMarker`, een clientcomponent die het teken zet of weghaalt.
    De inlogpagina haalt het ook weg: na een zachte navigatie naar een pagina die doorverwijst, wordt de layout niet opnieuw gevraagd.
    Uitloggen leidt naar de inlogpagina, en daar gaat het teken weg.
  - **Lezen:** `useSyncExternalStore` met `false` op de server, dus de HTML is voor elke bezoeker hetzelfde en er is geen hydratiefout.
    Zonder JavaScript is er geen item.
  - **Geen toegang:** het teken is een hulp om een koppeling te tonen.
    Wie het zelf maakt, komt bij de inlogpagina uit.
  - **Inhoud:** alleen het teken.
    Geen geheim, geen rol en geen adres, en het gaat nooit naar de server.
- **Waarom:** een redacteur komt zo vanuit het menu bij het beheer, zonder `/beheer` te typen.
  Het cookie van het beheer is `HttpOnly` en geldt alleen onder `/beheer`, dus de server ziet op een publieke pagina niet wie ingelogd is.
  Kon hij dat wel, dan werd elke pagina een pagina per bezoeker en werkte de cache niet meer.
  De themakeuze staat al zo in `localStorage`, en het past bij de bereidheid om voorkeuren op te slaan.
- **Nadeel:** het item verschijnt een moment na het laden, want de browser leest het teken pas na het hydrateren.
  Een redacteur die in een andere browser inlogt, ziet het item daar pas na een bezoek aan het beheer.
- **Gevolg:** het hoofdstuk Cookies op `/privacy` en de README van de site zeggen dat de browser van een redacteur dit teken bewaart.
- **Alternatieven:** een tweede cookie dat bij elk verzoek meegaat (een tweede cookie naast het enige cookie van de site); een verzoek naar `/beheer` bij elke paginaweergave van elke bezoeker (extra verkeer voor iedereen, en het beheer ziet elk bezoek); het cookie van het beheer voor de hele site laten gelden (elke pagina wordt een pagina per bezoeker, en het geheim gaat bij elk verzoek mee).
- **Later:** zie _De invoer van het verslag staat in `localStorage`, met een knop om te herstellen_ (10 november 2026): `localStorage` bewaart in het beheer ook de invoer van het formulier van een verslag, en de inlogpagina haalt die weg als de redacteur uitlogt.
- **Later:** zie _Loopt het menu door op een tweede rij, dan vult elke rij de breedte_ in `designsysteem/` (30 november 2026): onder 30rem staan de onderdelen verdeeld over de breedte, dus daar kunnen ze opschuiven als Beheer verschijnt.
  Vanaf 30rem blijft Forum waar het stond.
- **Later:** zie _Beheer staat al bij de eerste weergave in het menu_ in `designsysteem/` (29 december 2026, #2933): het item verschijnt niet meer pas na het laden, en de HTML heeft het voor iedereen, verborgen.
