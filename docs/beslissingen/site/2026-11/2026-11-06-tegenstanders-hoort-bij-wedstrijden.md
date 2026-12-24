# Tegenstanders hoort bij Wedstrijden

- **Datum:** 6 november 2026
- **Besluit:** Tegenstanders staat in de balk van Wedstrijden en niet als eigen onderdeel van het menu (#770).
  - **De adressen:** de lijst en de pagina's van de clubs staan op `/tegenstanders` en `/tegenstanders/<club>`.
    De oude adressen onder `/statistieken` geven "niet gevonden", zonder omleiding (zie _Adressen noemen de zaak en niet het menu, en er komen geen omleidingen_).
    `tegenstanders` staat in `reservedSlugs`.
  - **Het menu:** Wedstrijden is het huidige onderdeel op `/wedstrijden`, en op `/tegenstanders` en de pagina's van de clubs is het `aria-current="true"` met Tegenstanders als huidige subpagina in de balk, zoals Nieuws op Podcasts.
    Statistieken heeft geen balk meer.
  - **Wat meereist:** de keuze Alle wedstrijden / Eredivisie reist mee in de link van de balk.
    Het seizoen reist niet mee, want Tegenstanders telt alle seizoenen.
  - **De code:** de map `app/tegenstanders` en het slot `@subnav` verhuisden met `git mv`.
    `statisticsBar.tsx` is `matchesBar.tsx` geworden, en `opponentsPath` is `/tegenstanders`.
- **Waarom:** elk gegeven op een clubpagina komt uit de wedstrijden tegen die club, en je komt er via de clubnaam in een wedstrijdregel.
- **Alternatieven:** een eigen onderdeel Tegenstanders (vijf onderdelen).
  Onder Geschiedenis.
- **Later:** vervangt voor Tegenstanders de beslissing _Tegenstanders is een lijst van alle clubs en een pagina per club, onder Statistieken_ (31 oktober 2026).
  De balk heeft sinds #771 ook Cijfers, vóór Tegenstanders (zie _Cijfers staat in de balk van Wedstrijden, en Statistieken is geen onderdeel meer_).
