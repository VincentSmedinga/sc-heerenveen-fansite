# De pagina van de Uitblinker bewaart niets halverwege en laat na het opslaan alleen de eigen cijfers zien

- **Datum:** 22 november 2026
- **Besluit:** het formulier is een gewone `POST` met een serveractie.
  Met een gat in de cijfers bewaart de server niets en geeft de ingevulde cijfers en een fout per speler terug; de pagina toont een ErrorSummary "Nog 2 cijfers" met een link naar elke schaal.
  Na het opslaan stuurt de actie de supporter door naar de pagina, die de Notice met het sluitmoment, de knop "Wijzigen" en een tabel met alleen de eigen cijfers toont.
  "Wijzigen" is een formulier met `GET` en `wijzigen=1`, dat werkt zonder JavaScript.
  De teller "Nog 9 van 15 te gaan" komt alleen met JavaScript en is een status.
  Een schaal heeft de naam "Cijfer voor `<speler>`" en geen `required`, zodat de eigen fouten van de server tonen en niet die van de browser.
  Een cijfer van de supporter staat ook op "Alles wat we van je bewaren" (`ratingData`), en `player_ratings` komt in het exportplan met `supporter_id` als `NULL`.
  De pagina krijgt `noindex`, zoals de Prognose.
- **Waarom:** zo werkt alles zonder JavaScript, en blijven de gemiddelden en de cijfers van anderen uit beeld tot het venster dicht is (de tussenstand komt met #1472).
- **Alternatieven:** een cijfer direct bij het kiezen opslaan (halve formulieren, ongelijke aantallen cijfers); de ingevulde cijfers na een fout wissen.
- **Later:** sinds _De wedstrijdpagina toont de nieuwe cijfers pas als het venster sluit_ (22 november 2026) toont de tabel na het opslaan ook de kolom Gem met de tussenstand, en heet het bijschrift "Jouw cijfers en de tussenstand".
- **Later:** zie _Fans heeft minder tekst: geen ranglijst per jaar bij de Fantest en geen tussenstand bij de Uitblinker_ (21 december 2026, #2267): de kolom Gem en het bijschrift "Jouw cijfers en de tussenstand" zijn weer weg.
- **Later:** zie _Uitblinker en Fantest tonen hun tabellen en lijsten zoals de rest van de site_ (21 december 2026, #2273): de Notice met het sluitmoment is weg, de knop "Wijzigen" staat onder de tabel en de kop blijft "Geef je cijfers".
- **Later:** de onderdelen van Fans heten nu Foarsizzing (was Prognose), Útblinker (was Uitblinker), Fankwis (was Fantest) en Fan ’e tribune (was Van de tribune); zie _De onderdelen van Fans hebben Friese namen: Foarsizzing, Útblinker, Fjouwer, Fankwis en Fan ’e tribune_ en _De adressen van de onderdelen van Fans volgen hun Friese namen_.
- **Later:** sinds 21 december 2026 is "Wijzigen" een gewone link naar `?wijzigen=1`, geen formulier (#2315); zie _De andere knoppen in Fans die alleen naar een pagina gaan, zijn links in een balk of gewone links_.
