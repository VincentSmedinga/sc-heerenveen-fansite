# Show code en het paneel Code tonen de kortste code die het voorbeeld laat zien

- **Datum:** 8 november 2026
- **Besluit:** de stories die een hulpcomponent uit `ExamplePage.tsx` renderen, krijgen een korte `source.code` met de hand: alleen het component en zijn belangrijkste props.
  Het hulpbestand dat het hele bestand inlas, vervalt.
- **Waarom:** het hele bestand `ExamplePage.tsx` (287 regels) laat niet zien hoe je één component gebruikt, en de projecteigenaar wil per voorbeeld de minimale code.
- **Alternatieven:** het voorbeeld in de story zelf klein maken, zodat de gegenereerde JSX klopt en niet kan achterlopen; dan toont het canvas ook alleen het kleine voorbeeld in plaats van de volledige pagina.
  Of het hele bestand laten staan.
- **Nadeel:** een met de hand geschreven bron kan achterlopen op het voorbeeld.
  Bij een paar regels is dat te overzien.
- **Later:** dit vervangt het besluit van 22 oktober 2026 voor de stories met een hulpcomponent: daar was een bron met de hand afgewezen als dubbele code.
  De gegenereerde JSX voor stories zonder hulpcomponent blijft zoals hij was.
