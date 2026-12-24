# Fans heeft minder tekst: geen ranglijst per jaar bij de Fantest en geen tussenstand bij de Uitblinker

- **Datum:** 21 december 2026
- **Besluit:** de pagina Fans en de pagina's van de spellen verliezen tekst en links die dubbel zijn of niets toevoegen (#2267).
  - De ranglijst per jaar van de Fantest gaat weg, met kaart, link en pagina.
    `/fans/fantest/ranglijst` stuurt blijvend (308) door naar `/fans/fantest`, in `redirects` van `next.config.ts`.
    De pagina staat niet meer in de sitemap, de rooktest en de lijst van de e2e-tests.
  - De pagina Fans heeft onderaan geen link "Spelregels van alle spellen" meer.
    De link naar wat we bewaren (Privacy) blijft.
  - Elke link naar de spelregels heet "Alle spelregels", ook onder de verhalen van Van de tribune.
    De adressen blijven.
  - Op `/fans/uitblinker` toont de tabel na het opslaan alleen de eigen cijfers, met de trainer als laatste regel.
    De kolom Gem, "nog te weinig cijfers", de zin over de tussenstand en de uitblinker in tekst zijn weg, en `loadRunningCoachRating` is verwijderd omdat geen pagina hem nog leest.
    Na het sluiten verandert er niets.
- **Waarom:** een lijst van dezelfde mensen hoort niet twee keer op de site te staan.
  De tussenstand voor wie zelf cijfers gaf, is tekst die de pagina niet nodig heeft, en de cijfers van anderen blijven zo uit beeld tot het venster sluit.
  Het adres van de regels verandert pas bij het issue over de spelregels per spel.
- **Alternatieven:** de ranglijstpagina houden en alleen de link weghalen (de pagina blijft dan verweesd achter); de omleiding in de stap van de Fantest zetten (de pagina is dan een stap lang zonder link).
- **Later:** de onderdelen van Fans heten nu Foarsizzing (was Prognose), Útblinker (was Uitblinker), Fankwis (was Fantest) en Fan ’e tribune (was Van de tribune); zie _De onderdelen van Fans hebben Friese namen: Foarsizzing, Útblinker, Fjouwer, Fankwis en Fan ’e tribune_ en _De adressen van de onderdelen van Fans volgen hun Friese namen_.
