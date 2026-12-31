# Gespeelde minuten komen uit één functie in `packages/shared`, en een verslag dat niet af is heeft er geen

- **Datum:** 20 november 2026
- **Besluit:** gespeelde minuten worden uit het verslag berekend door één functie in `packages/shared`, en een wedstrijd zonder compleet verslag heeft geen minuten (#1468).
  `minutesPlayed` blijft die berekening.
  `reportFinished` zegt of een verslag af is: de status is `klaar` en elke rode of geel-rode kaart heeft zijn minuut.
  `playerMinutes` geeft de minuten van `minutesPlayed` voor een verslag dat af is, en `undefined` voor een verslag dat niet af is.
  De pagina van een wedstrijd rekent niet meer zelf, maar bouwt een verslag uit haar lijsten en gebruikt `minutesPlayed`.
  - **De minuut die de redactie typt telt zoals ze is:** een wissel in de blessuretijd van de eerste helft is minuut 45, en de functie rekent niet met blessuretijd.
  - **De status `klaar` is genoeg als teken van een verslag zonder fouten,** want het beheer zet een verslag met fouten terug naar `bezig` (`demote` in `apps/site/src/beheer/live-report.ts`, en de controle bij het opslaan in `actions.ts`).
- **Waarom:** de minuten staan niet in de gegevens van Wikipedia, wel in ons eigen verslag.
  Eén functie voorkomt dat de pagina, het formulier van de Uitblinker (#1470) en de spellen verschillende getallen geven.
- **Alternatieven:** de minuten opslaan (raakt achterop bij een gecorrigeerd verslag); de berekening per onderdeel herhalen.
- **Later:** zie _Per seizoen toont de minuten van een speler, als elke wedstrijd een opstelling heeft_ in `site/` (26 november 2026): de kaart Per seizoen rekent met `minutesPlayed` ook over een verslag dat niet af is.
- **Later:** de onderdelen van Fans heten nu Foarsizzing (was Prognose), Útblinker (was Uitblinker), Fankwis (was Fantest) en Fan ’e tribune (was Van de tribune); zie _De onderdelen van Fans hebben Friese namen: Foarsizzing, Útblinker, Fjouwer, Fankwis en Fan ’e tribune_ en _De adressen van de onderdelen van Fans volgen hun Friese namen_.
- **Later:** zie _De minuut van een rode kaart en van een wissel mag onbekend zijn_ (30 december 2026): `recordFinished` vraagt ook de minuut van elke wissel, en `minutesPlayed` geeft `undefined` voor een speler van wie we de minuten niet kennen.
