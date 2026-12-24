# /wedstrijden heeft een zijbalk van 32 rem met de stand en de uitslagen

- **Datum:** 26 oktober 2026
- **Besluit:** op `/wedstrijden` staat het programma in de hoofdkolom van 30 rem, en in de zijbalk van 32 rem de stand met daaronder de uitslagen.
  Alleen deze pagina wijkt af van de verdeling van 38, 2 en 24 rem.
- **Waarom:** de stand is een brede tabel met negen kolommen en past in 32 rem zonder te scrollen.
  Het programma is een lijst met korte regels en heeft aan 30 rem genoeg.
  De stand staat bovenaan de zijbalk, omdat dat is waar supporters het eerst naar kijken.
- **Hoe:** de pagina kiest de verdeling met `wide` op de `Page.Sidebar`, niet met een eigenschap van `Page.Body`, want de `Page.Body` staat in de layout van de site en is voor alle pagina's dezelfde.
  `Page.Body` ziet de brede zijbalk met `:has()`, zoals het ook een inleiding ziet.
  Vanaf 56 rem zijn de sporen `minmax(20rem, 30rem)` en `minmax(24rem, 32rem)`; samen met de 2 rem ertussen passen ze bij 56 rem in de 52 rem die er dan zijn.
  Tot 66 rem breed krimpen ze mee, de zijbalk dus het eerst tot 24 rem, en scrollt de tabel zo nodig in zijn eigen gebied.
  Onder 56 rem is er één spoor van hoogstens 38 rem, zoals op elke pagina.
  De cellen van een brede zijbalk staan altijd onder elkaar, ook onder de hoofdkolom, waar twee cellen van 16 rem naast elkaar zouden passen: de stand heeft de breedte van de kolom nodig.
  De volgorde in de bron is die op een telefoon: het programma, de stand, de uitslagen, zonder `order`.
  De bronvermelding staat onderaan de zijbalk, zodat ze op een telefoon na de uitslagen komt en niet tussen het programma en de stand.
- **Alternatieven:** alles in één kolom laten, zoals nu (de stand staat onderaan, onder een lange lijst); de verdeling voor alle pagina's wijzigen (raakt de homepage en de artikelen, die een smalle zijbalk nodig hebben).
- **Later:** zie _De stand toont geen doelpunten voor en tegen_.
  Zonder die twee kolommen past de tabel in de zijbalk van 32 rem; met ze was ze 23 pixels te breed.
- **Later:** zie _De kolommen van `/wedstrijden` zijn even breed_.
  Het programma staat in een hoofdkolom van 31 rem en de stand met de uitslagen in een zijbalk van 31 rem, met de bronvermelding als laatste.
- **Later:** zie _De kaarten van een zijbalk staan standaard onder elkaar, naast elkaar is een optie_.
  De cellen van een zijbalk staan nu standaard onder elkaar, dus `wide` hoeft ze niet meer onder elkaar te houden; het maakt alleen de zijbalk breder.
- **Later:** zie _De kaart Doelpunten per kwartier telt de doelpunten van de wedstrijden met bekende minuten_.
  De hoofdkolom heeft nu twee kaarten, het programma en daaronder de doelpunten per kwartier; op een telefoon is de volgorde het programma, de doelpunten per kwartier, de stand en de rest van de zijbalk.
- **Later:** zie _Op /wedstrijden hebben de kaarten met cijfers een zacht en een warm vlak, en de uitslagen staan in de hoofdkolom_.
  De uitslagen staan nu in de hoofdkolom na het programma, en de volgorde op een telefoon is Programma, Uitslagen, Stand, Doelpuntenmakers, De nul gehouden en Doelpunten per kwartier; de breedtes blijven.
- **Later:** zie _De site heeft vier onderdelen: Nieuws, Wedstrijden, Statistieken en Forum_ (31 oktober 2026): de kaarten met cijfers verhuizen naar `/statistieken`, dus de zijbalk van `/wedstrijden` houdt van die kaarten alleen de Stand.
- **Later:** zie _In het lopende seizoen staat de stand onder het programma_ (24 december 2026, #2546).
