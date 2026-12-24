# Een kop over de tegenstander is `relevant` van 3 dagen voor tot 3 dagen na de wedstrijd, en alleen als hij geen andere profclub noemt

- **Datum:** 30 oktober 2026
- **Besluit:** het venster van de regel over de tegenstander loopt van 3 dagen voor tot en met 3 dagen na de dag van de wedstrijd, en een kop die ook een andere profclub uit `otherClubGroups` noemt, telt niet.
  - `opponentDaysBefore` en `opponentDaysAfter` zijn allebei 3 in `apps/importer/src/relevance.ts`.
    Een bericht van 3 dagen voor de wedstrijd telt, een bericht van 4 dagen ervoor niet, en een bericht van 3 dagen erna telt, een bericht van 4 dagen erna niet.
  - `judgeRelevance` laat de kop alleen door als hij een naam van de tegenstander heeft en geen naam van een andere club in de lijst.
    Een club die naar een plaats heet, telt als andere club alleen met zijn volledige naam, zoals de lijst nu al doet.
    De woorden van de naam van de tegenstander tellen niet mee als andere club, zodat "Excelsior Maassluis" niet ook "Excelsior" uit Rotterdam is.
- **Waarom:** de meting op de berichten die de importer toen had (30 oktober 2026): van de 8 koppen die de regel `relevant` maakte, ging er 1 over de wedstrijd tegen ons.
  De andere 7 gingen over een andere wedstrijd van de tegenstander in dezelfde week: vijf koppen over N.E.C. tegen Groningen, zes dagen voor onze wedstrijd tegen N.E.C., een podcast over ADO, en het bekerduel van ADO bij Excelsior'31.
  In de dagen voor de wedstrijd gaat het nieuws over de tegenstander vooral over hun vorige wedstrijd, en dat gaat niet over ons.
  Een nabeschouwing komt meestal in de dagen na de wedstrijd, dus het venster erna is even lang als dat ervoor.
- **Nadeel:** een voorbeschouwing van meer dan 3 dagen voor de wedstrijd mist de regel.
  Een kop over de tegenstander in de 3 dagen na de wedstrijd, die niet over de wedstrijd gaat (zoals een podcast over ADO), blijft `relevant`.
  Een nabeschouwing van meer dan 3 dagen na de wedstrijd mist de regel ook.
- **Alternatieven:** het venster van 7 dagen aan beide kanten houden (7 van de 8 koppen waren een misser).
  3 dagen voor en 7 dagen na (de eerste versie van dit besluit): dat gaf dezelfde twee koppen, maar een langer venster laat meer koppen door die niet over de wedstrijd gaan.
  Alleen de aanscherping met de tweede club (dat haalt twee van de zeven missers weg).
  Alleen het kortere venster (dat haalt de vijf koppen over N.E.C. weg).
- **Later:** zie _Het nieuws over de tegenstander is zichtbaar vanaf de dag nadat beide clubs hun vorige wedstrijd speelden_ (11 november 2026): het venster ervoor verandert, de 3 dagen erna en de regel over een tweede profclub blijven.
