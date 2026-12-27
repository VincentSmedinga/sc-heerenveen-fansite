# De kaart Fjouwer op de wedstrijdpagina toont de meest gekozen spelers, pas vanaf de aftrap

- **Datum:** 22 november 2026
- **Besluit:** de wedstrijdpagina heeft vanaf de aftrap een kaart Fjouwer (`FjouwerCrowdCard`) met de spelers die fans het vaakst in hun vier hadden, als percentage van de fans met een vier.
  Vóór de aftrap staat er niets, ook geen aantal, en de pagina leest dan niets: wie nog kan wijzigen, ziet niet wat de rest kiest.
  `loadFjouwerCrowd` in `apps/site/src/fans/fjouwer-crowd.ts` rekent per fan de vier van de wedstrijd uit met `fourOf`, dus een geërfde vier telt mee.
  Een geërfde speler die zijn tien al heeft, telt niet mee, zoals in het formulier.
  Een geblokkeerd account telt niet mee en een opgeheven account telt voor de wedstrijd waarvoor het koos.
  De kaart toont de vijf meest gekozen spelers en meer bij gelijke aantallen op de vijfde plaats, op achternaam, met de hele naam bij twee spelers met dezelfde achternaam.
  Bij minder dan vijf fans (`crowdMinimum`, net als de Prognose) staat er alleen het aantal met een zin dat er te weinig fans meededen.
  Het getal komt uit een query die een minuut wordt bewaard per wedstrijd, niet uit het account van de bezoeker, zodat de pagina voor iedereen gelijk blijft.
  Een wedstrijd zonder vier, zoals een van vóór het spel, en een spel dat uit staat (`FANS_VIER`), hebben geen kaart.
  `BarList` kreeg een `unit` voor het procentteken.
- **Waarom:** een kaart met alleen getallen laat zien op wie de fans rekenden, zonder dat een keuze van een persoon te herleiden is.
  Pas vanaf de aftrap tonen houdt de eigen keuze een eigen keuze.
- **Alternatieven:** de aantallen ook vóór de aftrap tonen (iedereen kiest dan hetzelfde als de massa); de geërfde vier niet meetellen (dan telt een fan die niet opnieuw koos niet mee, terwijl zijn vier bij de aftrap stond).
- **Later:** zie _De volledige naam, behalve op het veld en de vakjes van Fjouwer_ (28 november 2026): de kaart toont van elke speler de volledige naam.
- **Later:** zie _Fans staat op elke omgeving aan, zonder instelling per onderdeel_ (16 december 2026, #2149): een spel kan niet meer uit staan.
  Een wedstrijd zonder vier heeft nog steeds geen kaart.
- **Later:** de onderdelen van Fans heten nu Foarsizzing (was Prognose), Útblinker (was Uitblinker), Fankwis (was Fantest) en Fan ’e tribune (was Van de tribune); zie _De onderdelen van Fans hebben Friese namen: Foarsizzing, Útblinker, Fjouwer, Fankwis en Fan ’e tribune_ en _De adressen van de onderdelen van Fans volgen hun Friese namen_.
- **Later:** zie _Een balk met een deel van een geheel is zo lang als het geheel_ in `designsysteem/` (27 december 2026, #2740): een volle balk op de kaart Fjouwer is 100% van de fans.
