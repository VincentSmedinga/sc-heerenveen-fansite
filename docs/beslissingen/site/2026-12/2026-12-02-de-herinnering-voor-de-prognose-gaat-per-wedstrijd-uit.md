# De herinnering voor de Prognose gaat per wedstrijd uit

- **Datum:** 2 december 2026
- **Besluit:** de dag voor de aftrap van elke open wedstrijd krijgt een supporter met de herinnering aan een bericht, als hij die wedstrijd nog niet voorspelde (#1908).
  - **Welke wedstrijden:** `sendReminders` loopt over `upcoming` van `predictionMatches`, op volgorde van aftrap.
    Een wedstrijd krijgt een bericht als zijn aftrap bekend is, nog niet is geweest en op de Nederlandse dag na vandaag valt.
    Een wedstrijd buiten de drie krijgt niets; komt hij er weer in, dan gaat zijn bericht alsnog uit.
  - **Het bericht:** per wedstrijd één, met het onderwerp en de tekst van tot nu.
    Liggen twee open wedstrijden op dezelfde dag, dan krijgt een supporter er twee.
  - **De limiet:** `FANS_REMINDER_LIMIT` telt de berichten van alle wedstrijden samen, de vroegste aftrap eerst; de rest volgt bij de volgende runs.
  - **De mail aan de redactie:** hoogstens één per run, en alleen uit de run die de herinneringen voor de wedstrijden van morgen begint.
    Zo komt hij niet elk kwartier en niet voor elke wedstrijd.
  - **Geen migratie:** `supporter_reminders` houdt al per supporter en wedstrijd bij dat het bericht uitging (`UNIQUE(supporter_id, match_id)`).
- **Waarom:** elke open wedstrijd heeft zijn eigen deadline, en een supporter die drie wedstrijden kan voorspellen, wil voor elk ervan een seintje.
  De limiet per run beschermt de zendlimiet van de hosting, dus hij telt alle berichten van een run samen.
- **Alternatieven:** alleen een herinnering voor de eerstvolgende wedstrijd, zoals tot nu; één mail met alle wedstrijden die een supporter nog niet voorspelde (een ander bericht, buiten #1908); een limiet per wedstrijd (een run kan dan drie keer zoveel berichten sturen); een mail aan de redactie voor elke wedstrijd die de limiet haalt.
- **Later:** de onderdelen van Fans heten nu Foarsizzing (was Prognose), Útblinker (was Uitblinker), Fankwis (was Fantest) en Fan ’e tribune (was Van de tribune); zie _De onderdelen van Fans hebben Friese namen: Foarsizzing, Útblinker, Fjouwer, Fankwis en Fan ’e tribune_ en _De adressen van de onderdelen van Fans volgen hun Friese namen_.
