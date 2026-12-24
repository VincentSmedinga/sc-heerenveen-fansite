# Het venster van de Uitblinker sluit op de eerstvolgende bekende aanvang of na zeven dagen, en de server beslist twee keer

- **Datum:** 22 november 2026
- **Besluit:** de laatste gespeelde wedstrijd is de wedstrijd van het venster.
  Het venster opent als het verslag af is (`playerMinutes` geeft dan minuten) en sluit op de eerste bekende aanvang van een latere wedstrijd die nog niet is gespeeld, of zeven dagen na de aanvang van de wedstrijd zelf, wat het eerst komt.
  Is de aanvang niet bekend, dan telt het begin van de dag (UTC).
  De regel staat op één plek, `packages/db/src/rating-window.ts`, zodat de site en de import dezelfde vraag stellen.
  De server beslist in de actie, en nogmaals in de `INSERT`: die selecteert alleen rijen als `UTC_TIMESTAMP()` voor het sluitmoment ligt, de wedstrijd gespeeld is, de speler van ons is en het account vóór de aanvang bestond en niet geblokkeerd is.
  Een trage aanvraag komt er zo niet na het sluiten doorheen.
  De lijst bevat de spelers van ons uit het verslag met minstens 30 minuten (`ratingMinimumMinutes`), op naam gesorteerd; een cijfer hoort bij de verschijning in het verslag (`player_ratings.appearance_id`).
  De cijfers van een opgeheven account blijven anoniem staan (`ON DELETE SET NULL`), die van een geblokkeerd account tellen niet mee in de gemiddelden.
- **Waarom:** de aanvang van de volgende wedstrijd is wat een supporter zelf verwacht, en zeven dagen vangt een wedstrijd zonder bekende vervolgwedstrijd op.
  De tweede controle in de `INSERT` is de enige die niet voorbij te lopen is met een trage aanvraag, zoals bij de Prognose.
- **Alternatieven:** het venster aan de klok van de applicatie binden (een trage aanvraag glipt erdoorheen); een eigen kolom met het sluitmoment (die kan van de wedstrijden afwijken als een aanvang verschuift).
- **Let op:** het formulier heeft nog geen cijfer voor de trainer (#1478), dus de teller en de teksten tellen alleen spelers.
- **Later:** zie _De hoofdtrainer krijgt in de Uitblinker een cijfer, als laatste groep van het formulier_ (22 november 2026): het formulier, de teller en de teksten tellen de trainer nu mee.
- **Later:** de onderdelen van Fans heten nu Foarsizzing (was Prognose), Útblinker (was Uitblinker), Fankwis (was Fantest) en Fan ’e tribune (was Van de tribune); zie _De onderdelen van Fans hebben Friese namen: Foarsizzing, Útblinker, Fjouwer, Fankwis en Fan ’e tribune_ en _De adressen van de onderdelen van Fans volgen hun Friese namen_.
- **Later:** zie _Útblinker telt alleen wedstrijden vanaf 1 januari 2027_ (22 december 2026): alleen een wedstrijd vanaf die dag kan een venster hebben.
