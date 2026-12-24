# De homepage en het nieuws zijn twee pagina's, en het forum staat bovenaan de zijbalk van de homepage

- **Datum:** 1 november 2026
- **Besluit:** `/` en `/nieuws` zijn twee pagina's met elk hun eigen inhoud.
  - **De homepage `/`** is de voorpagina van de hele site.
    Ze staat niet in het hoofdmenu (het logo wijst ernaartoe) en heeft geen balk met subpagina's.
    De hoofdkolom heeft bovenaan "Van de redactie", in de lange vorm, want daar komt de aankondiging van de livegang, en daaronder "Laatste nieuws" met tien koppen en de link "Alle nieuws" naar `/nieuws`.
    De zijbalk heeft bovenaan het forum ("Nieuwste discussies"), onze zustersite, en daaronder Wedstrijden, Stand en "Nieuwste podcasts".
  - **Het nieuws `/nieuws`** heet "Nieuws" en is het archief: de hoofdkolom heeft alleen koppen, 50 per pagina, met `?bron=` en `?pagina=` zoals eerder.
    De zijbalk heeft van boven naar beneden het filter per bron, één artikel van de redactie als één nieuwsregel (`NewsItem` met de bron "Van de redactie", zonder inleiding en zonder pictogram voor een andere site; zonder artikel geen kaart) en de kaart "Podcasts" met de nieuwste afleveringen.
    Er staan geen wedstrijdkaarten op.
  - **Het hoofdmenu** heeft Nieuws op `/nieuws`.
    Het is het huidige onderdeel op `/nieuws`, `/nieuws/podcasts`, `/nieuws/zoeken` en `/redactie/<naam>`, en de homepage heeft geen huidig onderdeel.
    De balk van Nieuws heeft Podcasts en Zoeken, in die volgorde, op die pagina's; het item Archief vervalt.
  - **Adressen:** geen omleidingen en `?nieuws=` is weg, want er zijn nog geen openbare links (#33).
  - **De aantallen:** elke kaart met een lijst toont standaard vijf items: de discussies en de afleveringen op de homepage, en de afleveringen op `/nieuws` (`itemsPerCard` in `apps/site/src/items-per-card.ts`).
    Het nieuws is de hoofdkaart: "Laatste nieuws" op de homepage blijft tien koppen (`firstHeadlines`), en de lijst op `/nieuws` blijft 50 per pagina (`headlinesPerPage`).
    Kaarten van een eigen soort, zoals de vorige en de volgende wedstrijd en de stand met drie clubs, houden hun eigen aantal.
    De toegestane maten zijn 5, 10, 20 en 50, vast in de code (`listSizes`), en elk aantal in dat bestand komt daaruit; een test zegt dat.
    Een bezoeker kiest geen maat.
    De kolommen zijn niet op gelijke lengte gebracht: bij 1100 pixels breed en met de verzonnen gegevens is de hoofdkolom van de homepage 1339 pixels hoog en de zijbalk 2055.
- **Waarom:** de homepage is het overzicht met de aankondiging bovenaan en het forum prominent, en het nieuws krijgt één plek met zijn eigen balk.
  Een item Nieuws dat naar de homepage wees, gaf op de homepage een balk met subpagina's die de projecteigenaar niet verwachtte.
  Zo bestaat er niets dubbel: Nieuws is het archief, dus een item Archief erbij is overbodig.
  Vijf items per kaart in de zijbalk zijn genoeg om te zien wat er is, en dezelfde maat op elke kaart houdt de pagina's gelijk.
  Een gelijke lengte van de kolommen is minder belangrijk dan genoeg items en gelijke aantallen.
- **Nadeel:** de hoofdkolom van de homepage is korter dan de zijbalk (1339 tegen 2055 pixels bij 1100 pixels), dus onder het nieuws staat leeg vlak naast de zijbalk.
  De hoogte hangt van de gegevens af: lange titels maken een kaart hoger.
  Op een telefoon staat de zijbalk van `/nieuws` na de 50 koppen en de paginering, dus het filter staat ver onderaan (zie #206).
- **Gevolg:** de pagina's en tests van `/` en `/nieuws`, het menu, de e2e-tests en de rooktest zijn bijgewerkt, en de kaarten voor discussies en podcasts zijn onderdelen in `apps/site/src/NewsCards.tsx` die beide pagina's gebruiken.
  Wat verderop in de tijd komt, zoals vijf wedstrijden op de kaart Wedstrijden (#516), verandert de hoogte van de zijbalk.
  De afleveringen van `/nieuws/podcasts` staan op 25 per pagina (`episodesPerPage` in `apps/site/src/podcasts.ts`), en dat is geen maat uit `listSizes`.
- **Alternatieven:** het item Nieuws op `/` laten staan met alleen de balk verborgen op de homepage (twee pagina's op één adres, en Nieuws is dan nooit een eigen plek).
  Een apart item Archief houden naast Nieuws (twee plekken voor dezelfde koppen).
  Omleidingen van de oude adressen (er zijn geen openbare links).
  Twee items per kaart in de zijbalk van de homepage, om de kolommen even lang te maken (de projecteigenaar koos op 1 november 2026 voor vijf per kaart; de eerste versie van dit besluit had twee).
  Een bezoeker laten kiezen tussen 5, 10, 20 en 50 (meer knoppen en een adres per keuze, terwijl de code de maten vastlegt).
  Een korte vorm van `ArticleCard` met de inleiding in de zijbalk van `/nieuws`, zonder "Lees verder" (een tweede vorm van een onderdeel voor één plek; de projecteigenaar koos op 1 november 2026 voor de nieuwsregel, zoals de andere kaarten).
- **Later:** zie _De kaart met podcasts toont de afleveringen van de laatste 8 dagen_ (7 november 2026): de kaart met podcasts op de homepage en op `/nieuws` toont alleen afleveringen van de laatste 8 dagen, tot vijf.
- **Later:** zie _Op de homepage staat Wedstrijden boven het forum_ (6 november 2026): de zijbalk van de homepage begint met Wedstrijden en Stand, dan het forum, dan de podcasts.
- **Later:** zie _De kaart Laatste nieuws toont de koppen van de laatste 3 dagen, minstens 5 en hoogstens 20_ (9 november 2026): de link heet "Al het nieuws", en "Laatste nieuws" toont geen vaste tien koppen (`firstHeadlines`) meer.
- **Later:** op 25 november 2026 staat "Nieuwste podcasts" niet meer in de zijbalk, maar in de hoofdkolom onder "Laatste nieuws" (zie _Elk open spel heeft een kleine kaart op de voorpagina, onder het forum_, #1645).
- **Later:** zie _Op Nieuws staat geen kaart met podcasts_ (24 december 2026, #2546): `/nieuws` heeft die kaart niet meer.
