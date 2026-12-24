# Een verhaal bij een wedstrijd heeft een eigen pagina onder `/fans/tribune`

- **Datum:** 20 december 2026
- **Besluit:** een fan schrijft, wijzigt en verwijdert het verhaal bij een wedstrijd op `/fans/tribune/wedstrijden/<seizoen>/<wedstrijd>` (#2230).
  De pagina is `noindex` en heeft geen balk met de spellen.
  - **Een verhaal** is platte tekst van hoogstens 320 tekens in één alinea.
    Regeleinden en stuurtekens worden een spatie.
    Links worden geen link.
  - **Eén verhaal per wedstrijd:** de tabel `supporter_stories` heeft een unieke sleutel op account en wedstrijd.
    Twee keer dezelfde tekst versturen geeft één verhaal en telt één keer.
    Is er al een ander verhaal, dan zegt de pagina dat en toont het dat.
  - **Hoogstens 10 keer per dag** insturen of wijzigen, geteld per account op de dag in Nederland.
    Verwijderen geeft geen nieuwe ruimte.
    Opslaan zonder iets te veranderen telt niet en zet het verhaal niet opnieuw in de wacht.
  - **Een wedstrijd zonder pagina** (bijvoorbeeld na een wijziging in het programma) houdt het verhaal van de fan leesbaar en verwijderbaar.
  - **Een geblokkeerd account** kan niet insturen of wijzigen, wel lezen en verwijderen.
  - **Niet ingelogd** staat op de pagina zelf de kaart om in te loggen, die dezelfde velden gebruikt als `/fans/inloggen`, en na de link kom je terug bij dezelfde wedstrijd.
  - **De status** is de enige kolom voor het oordeel van de redactie.
    Wie besliste en wanneer, hoort bij het scherm in Beheer (#2231).
- **Waarom:** het formulier staat los van de wedstrijdpagina, zodat het cookie van de fan alleen onder `/fans` meegaat.
  De teller staat op de rij van het account en wordt in dezelfde transactie bijgewerkt als het verhaal.
  Zo kan een dubbele klik de grens niet omzeilen.
- **Alternatieven:** het formulier op de wedstrijdpagina (dan moet het cookie van de fan ook daar meegaan en kan de pagina niet voor iedereen hetzelfde zijn); een eigen tabel voor de teller (meer opslag voor twee kolommen); de grens per 24 uur (een fan ziet dan niet wanneer het weer kan).
- **Later:** zie _Een fan schrijft ook bij een speler, in dezelfde tabel en op dezelfde pagina's_ (20 december 2026): een verhaal kan ook bij een speler horen.
- **Later:** de onderdelen van Fans heten nu Foarsizzing (was Prognose), Útblinker (was Uitblinker), Fankwis (was Fantest) en Fan ’e tribune (was Van de tribune); zie _De onderdelen van Fans hebben Friese namen: Foarsizzing, Útblinker, Fjouwer, Fankwis en Fan ’e tribune_ en _De adressen van de onderdelen van Fans volgen hun Friese namen_.
