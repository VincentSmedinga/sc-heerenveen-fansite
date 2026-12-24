# Past een waarde niet naast haar term of antwoord, dan staat ze eronder

- **Datum:** 13 december 2026
- **Besluit:** een uitgelijnde `DescriptionList` en de uitslag van `QuizQuestion` houden twee delen naast elkaar tot er geen ruimte is (#1795).
  - In `DescriptionList` staat de waarde onder de term als ze niet op één regel naast die term past, en een woord dat langer is dan de regel breekt af.
    Een lange waarde bij gewone tekst gaat daardoor ook onder de term, in plaats van ernaast over meer regels te lopen.
  - In `QuizQuestion` gaat het percentage onder het antwoord als voor het antwoord minder dan 8 em overblijft.
    "Jouw keuze" gaat als geheel naar de volgende regel, en breekt alleen af waar de regel smaller is.
- **Waarom:** met de tekst van de browser op 200 procent was de pagina "Alles wat we van je bewaren" op 320 pixels 200 pixels te breed door een e-mailadres.
  De uitslag van een Fantest was 23 tot 43 pixels te breed.
  Dit is de regel van #1791 tot en met #1793: eerst afbreken, dan onder elkaar, en niets verbergen.
- **Alternatieven:** de waarde naast de term laten en in elk woord afbreken (een adres staat dan met een paar letters per regel).
  De lijst op een smalle kaart altijd onder elkaar zetten (dan verandert ook de gewone tekst op een telefoon).
- **Later:** de onderdelen van Fans heten nu Foarsizzing (was Prognose), Útblinker (was Uitblinker), Fankwis (was Fantest) en Fan ’e tribune (was Van de tribune); zie _De onderdelen van Fans hebben Friese namen: Foarsizzing, Útblinker, Fjouwer, Fankwis en Fan ’e tribune_ en _De adressen van de onderdelen van Fans volgen hun Friese namen_.
