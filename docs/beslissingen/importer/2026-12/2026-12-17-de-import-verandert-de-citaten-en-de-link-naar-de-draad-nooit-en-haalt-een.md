# De import verandert de citaten en de link naar de draad nooit, en haalt een wedstrijd daarmee niet weg

- **Datum:** 17 december 2026
- **Besluit:** de import schrijft `matches.forum_thread` en de tabel `match_quotes` (#2187) nooit.
  Een wedstrijd met een link naar de draad of met een citaat blijft bestaan als Wikipedia hem laat vallen, zoals een wedstrijd met invoer van de redactie of een verslag (`readQuoted` in `edited-matches.ts`).
  Verandert de pagina de datum, de club of de uitslag van zo'n wedstrijd, dan blijven de link en de citaten staan.
  Een wijziging die al wachtte op een besluit om de wedstrijd weg te halen, kan een mens in het beheer nog wel overnemen (`decideChange`); dan gaan de citaten mee, zoals bij het overnemen van elke andere wijziging.
- **Waarom:** de wedstrijd heeft anders geen rij meer, en met haar verdwijnen de citaten die een redacteur koos (`onDelete: cascade`).
- **Alternatieven:** een wedstrijd die Wikipedia laat vallen altijd weghalen en de citaten laten verdwijnen (een redacteur verliest werk zonder het te merken); de wedstrijd zeven dagen laten staan (de citaten verdwijnen dan alsnog).
- **Later:** sinds 20 december 2026 geldt hetzelfde voor een wedstrijd met een verhaal van een fan (#2230, zie _Een verhaal bij een wedstrijd heeft een eigen pagina onder `/fans/tribune`_ in `site/`).
  Verwijdert een redacteur de wedstrijd zelf, dan gaan de verhalen mee.
- **Later:** de onderdelen van Fans heten nu Foarsizzing (was Prognose), Útblinker (was Uitblinker), Fankwis (was Fantest) en Fan ’e tribune (was Van de tribune); zie _De onderdelen van Fans hebben Friese namen: Foarsizzing, Útblinker, Fjouwer, Fankwis en Fan ’e tribune_ en _De adressen van de onderdelen van Fans volgen hun Friese namen_.
