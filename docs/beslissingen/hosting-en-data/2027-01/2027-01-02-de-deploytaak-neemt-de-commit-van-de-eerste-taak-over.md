# De deploytaak neemt de commit van de eerste taak over, en de eerste taak gelooft de gebeurtenis

- **Datum:** 2 januari 2027
- **Besluit:** een leeg antwoord van GitHub houdt een commit niet meer ongemerkt tegen.
  - De deploytaak krijgt de commit van de eerste taak mee en neemt die, of een nieuwere die beide controles doorstond.
  - De eerste taak gelooft de gebeurtenis: de workflow die haar startte, is geslaagd.
  - Naar de andere workflow vraagt ze met de SHA, als de lijst met geslaagde runs de commit niet noemt.
  - Noemt GitHub dan geen enkele run, dan is de run rood.
    Elke push naar `main` start beide workflows, dus dat antwoord klopt niet.
  - Elk antwoord staat in het logboek.
- **Waarom:** de eerste taak kan een fout leeg antwoord niet onderscheiden van "nog niet klaar".
  Een vraag met de SHA doet dat wel: een run die nog loopt, staat erin.
- **Nadeel:** zegt GitHub van een run die al klaar is dat hij nog loopt, dan blijft de run groen.
- **Alternatieven:** de vraag na een wachttijd herhalen, dat vertraagt elke run waarin nog niets klaar is; elke run zonder deploy rood maken, dan betekent rood niets meer.
