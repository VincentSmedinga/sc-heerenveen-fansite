# Elke gebeurtenis van het snelle scherm voegt toe in een transactie met een slot op de wedstrijd

- **Datum:** 8 november 2026
- **Besluit:** `addLiveEvent` en `removeLiveEvent` (`apps/site/src/beheer/live-report.ts`) lezen het bewaarde verslag, controleren de nieuwe gebeurtenis en voegen één rij toe of halen er één weg, in één transactie die eerst de rij van de wedstrijd vergrendelt (`for update`), zoals elke andere opslag van een verslag.
  De rest van het verslag wordt niet opnieuw geschreven, dus de rijen van de spelers houden hun id.
  Twee redacteuren die tegelijk een gebeurtenis toevoegen, wachten op elkaar en allebei de gebeurtenissen blijven staan.
  De transactie loopt via `retryOnDeadlock`.
  - Het volledige formulier draagt een tekst mee van het verslag waarmee het werd geopend (`reportBasis`, een korte hash van de inhoud).
    `saveReport` vergelijkt die binnen de transactie met het bewaarde verslag.
    Is het verslag veranderd, dan schrijft het niets, zegt het formulier dat iemand anders het verslag heeft bewaard en houdt het wat is getypt.
    Een formulier zonder die tekst slaat op zoals voorheen.
  - Ook het scherm van plakken draagt de tekst mee, want het slaat op met dezelfde actie.
- **Waarom:** het volledige formulier schrijft het hele verslag opnieuw, en de laatste opslag won zonder dat iemand het merkte.
  Een gebeurtenis die tijdens de wedstrijd tussendoor wordt ingevoerd, zou zo verdwijnen.
  Het slot op de wedstrijd bestond al voor het volledige formulier en voor "Wedstrijd afgelopen", dus alle schrijvers wachten op dezelfde rij en kunnen elkaar niet in een kring blokkeren.
- **Alternatieven:** de laatste opslag laten winnen; het verslag vergrendelen voor één redacteur; een versienummer in `match_reports` (een migratie voor iets wat de inhoud al zegt).
- **Later:** zie _Een verslag dat openstond voor een andere persoon van een tegenstander, wordt niet opgeslagen_ onderaan dit bestand.
