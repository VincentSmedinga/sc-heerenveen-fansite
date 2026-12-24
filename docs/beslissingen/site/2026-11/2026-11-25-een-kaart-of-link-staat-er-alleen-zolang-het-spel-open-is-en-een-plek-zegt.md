# Een kaart of link staat er alleen zolang het spel open is, en één plek zegt wanneer

- **Datum:** 25 november 2026
- **Besluit:** een kaart of link staat er alleen zolang het spel open is, en is voor iedereen gelijk (#1645).
  `loadOpenGames` (`apps/site/src/fans/open-games.ts`) is de ene plek die dat beslist, voor de voorpagina, Wedstrijden en later `/fans`.
  Het gebruikt de regels van de spellen zelf en leest bij elk bezoek, zonder eigen geheugen.
  Een spel dat niet gelezen kan worden, valt weg en komt in het logboek.
  De Fantest sluit als de volgende maand begint.
- **Waarom:** de pagina's blijven kort en cachebaar, en wat van jou is, staat op `/fans` en op de pagina van het spel.
  Lezen bij elk bezoek houdt de kaart gelijk met de klok.
- **Alternatieven:** de kaart altijd tonen, met de stand of de laatste uitblinker; de open spellen een paar minuten bewaren (dan blijft een gesloten spel langer staan).
- **Later:** de onderdelen van Fans heten nu Foarsizzing (was Prognose), Útblinker (was Uitblinker), Fankwis (was Fantest) en Fan ’e tribune (was Van de tribune); zie _De onderdelen van Fans hebben Friese namen: Foarsizzing, Útblinker, Fjouwer, Fankwis en Fan ’e tribune_ en _De adressen van de onderdelen van Fans volgen hun Friese namen_.
