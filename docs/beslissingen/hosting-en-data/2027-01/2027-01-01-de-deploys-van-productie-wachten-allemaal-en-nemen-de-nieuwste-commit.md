# De deploys van productie wachten allemaal en nemen de nieuwste commit

- **Datum:** 1 januari 2027
- **Besluit:** de deploys en de imports van productie staan in de groep `production` met `queue: max`.
  - Een eerste taak zonder groep beslist of er iets te deployen is: alleen de run van de nieuwste commit die door de controles kwam, gaat door.
  - De deploytaak zoekt die commit opnieuw als hij aan de beurt is.
  - Een automatische deploy vergelijkt hem met `.release` op de host en gaat nooit terug.
- **Waarom:** GitHub houdt standaard één wachtende run per groep, en een nieuwere annuleert hem.
  Zo kon een import of een latere run een deploy ongemerkt weggooien.
  Met `queue: max` wachten er tot 100.
  De volgorde in de rij doet er niet toe, omdat elke deploy de nieuwste neemt.
- **Nadeel:** slagen beide controles tegelijk, dan kan dezelfde commit twee keer worden gedeployd.
- **Alternatieven:** de commit van de run zelf deployen, waarbij een oudere run een nieuwere versie kan overschrijven; de laatste deploy uit de lijst Deployments van GitHub lezen, die de commit van `main` noemt en niet de gebouwde.
- **Later:** zie _De deploytaak neemt de commit van de eerste taak over, en de eerste taak gelooft de gebeurtenis_: de deploytaak zoekt niet meer alleen zelf, ze neemt de commit van de eerste taak of een nieuwere.
