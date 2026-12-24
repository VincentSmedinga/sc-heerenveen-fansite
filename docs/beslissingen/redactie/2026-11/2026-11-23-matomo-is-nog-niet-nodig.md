# Matomo is nog niet nodig

- **Datum:** 23 november 2026
- **Besluit:** we installeren geen Matomo en zetten geen programma van een ander bij de teller.
  De eigen teller doet wat we nu nodig hebben, en we kijken opnieuw als er een vraag is die totalen niet beantwoorden.
- **Waarom:** Matomo vraagt een PHP-programma om bij te werken, een extra database op de host en gegevens per bezoek, en geeft vooral het pad per bezoek, dat we niet willen.
- **Alternatieven:** Matomo op een eigen subdomein, gevoed vanuit de proxy; Matomo met een script in de pagina (een script, dat we niet willen); een dienst van een ander (breekt de belofte "geen verzoeken aan derden").
- **Later:** vervangt niets; sluit aan op _We tellen paginaweergaven en unieke bezoekers per dag, met een kenmerk dat elke dag wisselt_.
- **Later:** sinds 22 december 2026 telt de site niet meer zelf (zie _De site telt zelf geen bezoeken meer_ in `redactie/`): de eigen teller is weg, dus er is nu niets dat de totalen geeft.
  Een dienst voor de plaats van de teller is een eigen besluit.
