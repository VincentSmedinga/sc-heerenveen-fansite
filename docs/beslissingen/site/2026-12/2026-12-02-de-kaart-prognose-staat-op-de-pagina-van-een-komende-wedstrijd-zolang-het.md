# De kaart Prognose staat op de pagina van een komende wedstrijd zolang het formulier openstaat, ook zonder voorspellingen

- **Datum:** 2 december 2026
- **Besluit:** de kaart toont bij een wedstrijd waarvoor het formulier openstaat het aantal voorspellingen, of zegt dat niemand voorspelde, en linkt naar het spel (#1906).
  Een wedstrijd waarvoor het formulier niet openstaat, houdt de kaart alleen als iemand voorspelde.
  - **De tekst zonder voorspellingen:** "Nog niemand voorspelde deze wedstrijd." en de link "Voorspel als eerste" naar `/fans/prognose`.
    Met voorspellingen blijft het "Voorspel ook".
  - **Wanneer het formulier openstaat:** dat zegt één functie, `isFormOpen` in `apps/site/src/fans/prediction.ts`: de wedstrijd die nu te voorspellen is (`predictionMatches`), met een bekende aftrap die nog niet is geweest.
    De kaart en het opslaan van een voorspelling vragen het allebei daar.
    Nu is dat de eerstvolgende wedstrijd; #1907 maakt er drie van, op die ene plek.
  - **Niets persoonlijks:** de kaart leest alleen het aantal (`matchCrowd`, een minuut gecachet) en of het formulier openstaat, zodat de pagina voor elke bezoeker gelijk blijft.
- **Waarom:** de pagina van een komende wedstrijd is de plek waar een fan het spel kan vinden, en zonder kaart weet hij niet dat het er is.
  De beslissing dat een spel zonder iets te tonen geen kaart heeft, bedoelde een afgelopen wedstrijd zonder cijfers.
- **Alternatieven:** de kaart alleen met voorspellingen, zoals tot nu; een link bij de wedstrijd in plaats van een kaart.
- **Later:** zie _De Prognose is open voor de komende drie wedstrijden_ (2 december 2026): het formulier staat open voor de eerste drie komende wedstrijden met een bekende aftrap, en de link van de kaart gaat naar de kaart van die wedstrijd, `/fans/prognose#wedstrijd-<nummer>`.
- **Later:** de onderdelen van Fans heten nu Foarsizzing (was Prognose), Útblinker (was Uitblinker), Fankwis (was Fantest) en Fan ’e tribune (was Van de tribune); zie _De onderdelen van Fans hebben Friese namen: Foarsizzing, Útblinker, Fjouwer, Fankwis en Fan ’e tribune_ en _De adressen van de onderdelen van Fans volgen hun Friese namen_.
