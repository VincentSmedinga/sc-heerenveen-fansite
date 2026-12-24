# Elke pagina van Fans heeft één soort link terug, of weet waarom niet

- **Datum:** 21 december 2026
- **Besluit:** een pagina van Fans die onder een andere pagina hangt, heeft bovenaan een link terug met de pijl naar links, in het gebied `back` boven de kop (#2328).
  De tekst is alleen de naam van de pagina waarheen hij gaat, zoals "Fans" of "Foarsizzing", zonder "Terug naar".
  - **Eén onderdeel:** `BackLink` in `apps/site/src/fans/BackLink.tsx` (`Page.Back`, `Text` en `Link`).
    `RulesPage`, `StoryPageView` en de pagina's van de spellen en van Mijn account gebruiken het; `BackToAccount` is weg.
    Het staat in de site en niet in het designsysteem, omdat het alleen de vaste plek en de regel van Fans vastlegt.
    De bouwstenen (`Page.Back` en `Link`) staan in het designsysteem.
  - **Naar Fans:** de pagina's van de vier spellen en van Fan ’e tribune, Mijn account, Aanmelden en Inloggen.
  - **Naar het spel of de pagina erboven:** de subpagina's van een spel gaan naar dat spel, de pagina's van Mijn account naar Mijn account, en de verhalen bij een speler of een wedstrijd naar de naam van de speler en naar "Wedstrijd".
  - **Naar het formulier:** de pagina's "verstuurd" van Aanmelden, Inloggen en e-mailadres wijzigen, zodat je een verkeerd adres kunt herstellen.
  - **Geen link terug:** de pagina's "bevestigen" (ook bij een verlopen link) bieden al een nieuwe link aan; Geblokkeerd, Herinnering uitzetten, Account opgeheven zijn eindpagina's; Fans zelf is de pagina waar ze naartoe gaan.
    "Nee, terug" op de bevestiging van het opheffen blijft een link in de balk van de kaart.
- **Waarom:** er waren drie manieren en twee soorten tekst; één regel maakt dat een bezoeker weet wat hij aantreft.
  Een link terug lijkt nooit op een knop.
- **Alternatieven:** het onderdeel in het designsysteem; "Terug naar …" houden (langer, en de naam van de pagina is wat een schermlezer nodig heeft); een link terug ook op de pagina's "bevestigen" (een tweede uitweg naast de nieuwe link verwart).
