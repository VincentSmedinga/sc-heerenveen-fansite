# Van de tribune heeft een eigen pagina, `/fans/tribune`, en een plek in de balk van Fans

- **Datum:** 21 december 2026
- **Besluit:** Tribune is het vijfde onderdeel in de balk van Fans en heeft een eigen pagina, `/fans/tribune` (#2275).
  - **Zonder login** staat er wat Van de tribune is, met de kaart om in te loggen erin, en daaronder "Nieuwste verhalen".
    In de zijkolom staan "In cijfers" (het aantal verhalen en waar ze over gaan) en de spelregels.
  - **Met login** staat er een kaart om een verhaal te schrijven (over de laatste wedstrijd of over een speler), dan "Je verhalen" met een kaart per verhaal, dan "Nieuwste verhalen".
    In de zijkolom staan alleen de spelregels.
    Een geblokkeerd account heeft de kaart om te schrijven niet, maar kan zijn verhalen wel lezen en verwijderen.
  - **De nieuwste verhalen** zijn de drie nieuwste goedgekeurde verhalen van iedereen, bij elke wedstrijd en elke speler, met alleen de schermnaam van de schrijver, zoals op de pagina's van wedstrijden en spelers.
  - **"Je verhalen" verhuist** van Mijn account naar deze pagina.
    De pagina "Alles wat we van je bewaren" houdt de kaart, omdat die toont wat we van je bewaren.
  - **De balk met spellen** staat op de pagina Tribune en op de spelregels ervan, en niet op de formulieren van een verhaal eronder (`isAccountPath`).
  - **De kaart op Fans** is een halve kaart in het raster, na de vier spellen, voor een fan die is ingelogd.
    Ze zegt hoeveel verhalen de fan op de site heeft en hoeveel er wachten, en heeft geen Tag en geen punten.
  - **Zoekmachines:** de pagina staat in de sitemap en `robots.txt` staat `/fans/tribune` toe, net als bij de Fantest.
    Is een fan ingelogd, dan zegt de pagina `noindex`, want dan staan zijn eigen verhalen erop.
- **Waarom:** Van de tribune is een onderdeel van Fans met een eigen plek nodig, en de verhalen van een fan horen bij de plek waar hij ze schrijft.
  Mijn account gaat dan alleen nog over het account.
- **Alternatieven:** "Je verhalen" op Mijn account laten staan (dan zoekt een fan zijn verhalen op een andere plek dan waar hij ze schrijft); de pagina uit de sitemap laten (de pagina is voor iedereen gelijk en heeft een eigen beschrijving).
- **Keuze bij het bouwen:** "Over een speler" gaat naar de lijst met spelers, want een verhaal over een speler begint op de pagina van die speler.
- **Later:** de onderdelen van Fans heten nu Foarsizzing (was Prognose), Útblinker (was Uitblinker), Fankwis (was Fantest) en Fan ’e tribune (was Van de tribune); zie _De onderdelen van Fans hebben Friese namen: Foarsizzing, Útblinker, Fjouwer, Fankwis en Fan ’e tribune_ en _De adressen van de onderdelen van Fans volgen hun Friese namen_.
- **Later:** zie _Een fan kan een verhaal over een speler zonder pagina lezen en verwijderen, niet wijzigen_ en _Bezoekers zien een verhaal over een speler zonder pagina nergens_ (23 december 2026, #2420).
- **Later:** de site noemt een tekst van een fan nu een stukje: de koppen en links heten "Nieuwste stukjes" en "Je stukjes"; zie _Een tekst van een fan in Fan ’e tribune heet een stukje_ (28 december 2026, #2825).
