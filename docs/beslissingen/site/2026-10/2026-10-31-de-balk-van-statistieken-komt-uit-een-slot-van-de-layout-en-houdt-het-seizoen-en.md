# De balk van Statistieken komt uit een slot van de layout en houdt het seizoen en de keuze vast

- **Datum:** 31 oktober 2026
- **Besluit:** de links van de balk onder het hoofdmenu bij Statistieken, Spelers en Tegenstanders, houden het seizoen en de keuze tussen alle wedstrijden en de Eredivisie vast (#498).
  De balk komt uit een nieuw slot van de layout, `@subnav`, en niet meer uit de vaste lijst in `SiteNavigation`.
  - **De adressen:** op `/statistieken/2025-26?competitie=eredivisie` gaat Spelers naar `/statistieken/spelers/2025-26?competitie=eredivisie`, en op Spelers gaat Tegenstanders naar `/statistieken/tegenstanders?competitie=eredivisie`.
    Het lopende seizoen heeft zoals overal één adres zonder seizoen, en zonder keuze is er geen parameter.
    Tegenstanders telt alle seizoenen, dus die link houdt alleen de keuze vast.
    Een keuze die de pagina niet kent is de pagina "niet gevonden", en dan wijzen de links naar de standaard.
  - **Het hoofdmenu** houdt niets vast: Statistieken in het menu is altijd `/statistieken`, het lopende seizoen met alle wedstrijden.
    De balk heeft geen link terug naar Statistieken; dat is het item van het menu.
  - **Het slot:** `layout.tsx` zet `@subnav` naast `@shortcuts` en geeft het aan `SiteNavigation` (`statisticsBar`), dat het aan het item Statistieken geeft.
    Alleen de pagina's van Statistieken hebben een route in het slot: `/statistieken`, `/statistieken/<seizoen>`, `/statistieken/spelers`, `/statistieken/spelers/<seizoen>`, `/statistieken/tegenstanders` en `/statistieken/tegenstanders/<club>`.
    Elke route leest `?competitie=` en het seizoen uit het adres op de server en tekent de balk met dezelfde functie, `StatisticsBar` in `src/statisticsBar.tsx`.
    Elk ander adres, ook de homepage, krijgt een leeg slot (`[...rest]`, `page.tsx` en `default.tsx`).
  - **Het designsysteem:** een item van `Navigation` kreeg de eigenschap `bar`, een `ReactNode` die de balk vervangt die `Navigation` uit `subitems` tekent, onder dezelfde voorwaarden.
    De balk zelf is nu een eigen onderdeel, `NavigationBar`, zodat een pagina hem kan tekenen.
    De `subitems` blijven nodig, want die zeggen welke subpagina de huidige is.
    Zonder `bar` is de uitvoer gelijk aan die van vroeger, dus de balk van Nieuws verandert niet; een test laat dat zien.
- **Waarom:** de keuze staat in de query string, en die lezen kan alleen een pagina of een slot op de server, of een clientcomponent met `useSearchParams`.
  `useSearchParams` in een clientcomponent van de root-layout vraagt een Suspense-grens in de layout, en die raakt elke pagina van de site; zonder JavaScript kent de balk de keuze dan ook niet.
  Een slot doet dat in de HTML van de server, voor alleen de pagina's die het nodig hebben, zoals `@shortcuts` dat voor de balk "Op deze pagina:" al doet.
  De balk blijft zo in het `li` van zijn onderdeel in de ene `nav`, zoals _Het hoofdmenu en het submenu zijn één `nav` tussen de `header` en de `main`, met een geneste lijst_ wil.
- **Gemeten:** de build van deze branch en die van `main` hebben dezelfde vier statische routes (`/_global-error`, `/_not-found`, `/contact/verstuurd` en `/manifest.webmanifest`).
  Alle andere pagina's waren al dynamisch en zijn dat gebleven; geen pagina is dynamisch geworden.
  De pagina's van Statistieken lezen al `searchParams`, dus het slot kost daar geen extra render.
- **Nadeel:** de negen kleine bestanden in `app/@subnav` (zes routes en drie lege) volgen de pagina's van Statistieken; een nieuwe pagina op een dieper adres krijgt zonder route in het slot geen balk.
  Een pagina op één niveau onder `/statistieken` valt onder `[seizoen]`, en een adres dat geen seizoen is, krijgt daar de balk naar het lopende seizoen.
  Een "niet gevonden" onder een diepere map heeft geen balk meer, waar de vaste lijst hem wel liet zien.
  Het slot en de zichtbare balk zijn los van elkaar: het slot tekent de links, `SiteNavigation` kiest uit het pad of ze getoond worden.
  Komt er ooit `next/link`, dan wordt de balk bij een klik vervangen door de balk van de volgende pagina en gaat de focus verloren.
  Nu laadt elke klik de hele pagina, want de site heeft geen `next/link`: de balk is met elke pagina nieuw en de focus begint bovenaan, zoals na elke andere link.
  Een e2e-test controleert de volgorde van het toetsenbord in het menu en de balk.
- **Alternatieven:** `useSearchParams` met een Suspense-grens in `SiteNavigation` (raakt elke pagina en werkt niet zonder JavaScript).
  Het hele menu als slot, `@menu` (het menu wordt bij elke pagina een nieuw onderdeel).
  De balk als tweede `nav` in `@shortcuts` (twee landmarks en een nieuw onderdeel in plaats van de geneste lijst).
  De URL van het verzoek in een header lezen in de layout (elke pagina wordt dynamisch; zie _Het hoofdmenu leest het pad in een clientcomponent_).
  De keuze onthouden in een cookie (zie _De statistieken tellen standaard alle wedstrijden_).
- **Later:** zie _Het hoofdmenu neemt het seizoen van de pagina mee_ (1 november 2026): op de pagina van een afgelopen seizoen is Statistieken in het menu het adres van dat seizoen (`/statistieken/2025-26`) en niet meer altijd `/statistieken`, en Wedstrijden is dat ook; de keuze tussen alle wedstrijden en de Eredivisie houdt het menu nog steeds niet vast.
- **Later:** zie _De schakelaars wisselen met JavaScript in de pagina, en de links blijven de terugval_ (4 november 2026): een klik op Welke wedstrijden wisselt met de router, zonder een nieuwe pagina.
  De balk blijft staan, `@subnav` ververst zijn links met de nieuwe keuze, en de focus blijft op de link waarop is geklikt.
  Voor elke andere link geldt wat hier staat.
- **Later:** sinds #769 (6 november 2026) heeft de balk van Statistieken alleen nog Tegenstanders, want Spelers is een onderdeel van het hoofdmenu (`/spelers`, zonder balk).
  Het seizoen reist mee via het hoofdmenu (`hrefOf`), en de keuze Alle wedstrijden / Eredivisie via de balk van Statistieken.
  De slot `@subnav` heeft geen route meer voor Spelers.
- **Later:** sinds #770 (6 november 2026) is het de balk van Wedstrijden, met alleen Tegenstanders.
  Het slot `@subnav` heeft routes voor `/wedstrijden` en `/tegenstanders`, en Statistieken heeft geen balk meer.
  De bestanden heten `matchesBar.tsx` en `MatchesBar`.
