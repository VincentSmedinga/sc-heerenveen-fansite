# Het beheer heeft een balk onder de kop met de schermen, en geen eigen schil

- **Datum:** 2 november 2026
- **Besluit:** het beheer houdt de kop en de voet van de site, met onder het hoofdmenu een balk met de schermen op elke pagina onder `/beheer`, behalve de inlogpagina's.
  Een beheerder ziet Beheer, Berichten, Artikelen, Wedstrijden en Bezoek, een moderator Berichten.
  Wie is ingelogd en de knop Uitloggen staan niet in de balk maar op de startpagina van het beheer, onder de kop: één plek is genoeg, en in de balk passen ze niet op een telefoon (de projecteigenaar koos dat op 2 november 2026).
  De lijst van schermen per rol staat op één plek (`apps/site/src/beheer/screens.ts`), zodat een nieuw scherm één regel erbij krijgt.
  De balk is `SectionBar` in het designsysteem, en de site tekent hem op de server uit de sessie (`AdminBar`), via het slot `@shortcuts` (`app/@shortcuts/beheer`).
  De balk is geen toegangscontrole: elke pagina roept `requireRole` zelf aan, en zonder geldige sessie is er geen balk.
- **Waarom:** er zijn nog maar vier of vijf schermen en de redactie kent de site, dus een eigen schil loont pas bij meer dan zes schermen.
  Wie in het beheer is, moet zien waar hij is en bij de andere schermen kunnen komen, ook op een telefoon.
  De balk staat niet in `app/beheer/layout.tsx`, zoals het issue (#617) zei: een layout tekent in de `Page.Body`, en een extra kind daar breekt de indeling van het raster en de kolommen, vooral bij een pagina met een introductie.
  Het slot staat tussen het hoofdmenu en de `Page.Body`, en leest de sessie op de server, dus de balk is er ook zonder JavaScript en zonder de markering in `localStorage` (die het menu alleen gebruikt om Beheer te tonen).
  `Page.Main` blijft een direct kind van `Page.Body`.
  Een nieuw onderdeel was nodig: `NavigationBar` hoort bij een onderdeel van het hoofdmenu en heeft de ruimte van die `nav` nodig.
  `SectionBar` heeft dezelfde uitstraling (de pillen van de submenubalk, dezelfde rij die zijwaarts scrolt) en hoort bij een onderdeel dat niet op elke pagina in het menu staat.
- **Alternatieven:** een eigen schil met een andere kop (veel werk, en de moderator verliest het menu); alleen de koppeling "Terug naar het beheer" op elke pagina houden (wijst niet naar de andere schermen); de balk als subitems van het item Beheer in het hoofdmenu (het item hangt af van de markering in de browser, dus een redacteur zonder `localStorage` ziet geen balk, en het menu kent de rol niet); de balk in `Page.Body` met CSS naar buiten trekken (zie _De balk komt via een slot in de layout, een parallelle route_).
- **Later:** zie _De balk komt via een slot in de layout, een parallelle route_ (27 oktober 2026): ook `/beheer` vult het slot `@shortcuts`, met een route voor de startpagina en een voor alles eronder.
- **Later:** zie _Uitloggen is de laatste knop van de balk van het beheer_ (2 november 2026): Uitloggen staat niet op de startpagina maar in de balk, op elke pagina; wie is ingelogd (het adres en de rol) blijft onder de kop op de startpagina.
- **Later:** zie _Eén balk voor de subpagina's van het hoofdmenu en de schermen van een onderdeel_ in `designsysteem/` (2 november 2026): `SectionBar` bestaat niet meer; het beheer gebruikt `NavigationBar` met een `label`, en die balk eindigt vanaf 66rem aan de rand van de kolom.
- **Later:** zie _Het menu van het beheer heeft vier groepen in twee regels_ (23 december 2026): de ene rij met alle schermen is nu twee regels met groepen, die afbreken en niet schuiven; "Beheer" heet daarin Overzicht.
