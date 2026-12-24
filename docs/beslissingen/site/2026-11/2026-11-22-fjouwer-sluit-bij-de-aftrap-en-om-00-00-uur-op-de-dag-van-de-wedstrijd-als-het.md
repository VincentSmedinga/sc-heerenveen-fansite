# Fjouwer sluit bij de aftrap, en om 00.00 uur op de dag van de wedstrijd als het uur nog niet bekend is

- **Datum:** 22 november 2026
- **Besluit:** de keuze voor een wedstrijd sluit bij de aftrap.
  Is het uur niet bekend, dan sluit ze om 00.00 uur Nederlandse tijd op de dag van de wedstrijd, en zegt de pagina dat.
  De kaart gaat over de eerste wedstrijd van het eerste elftal die nog niet is gesloten, in alle competities.
  Een afgelaste wedstrijd, of een uitgestelde zonder nieuwe datum, telt niet (de status is niet `scheduled`).
  Een uitgestelde wedstrijd met een nieuwe datum is dezelfde wedstrijd: de keuzes blijven staan en de deadline schuift mee.
  `fjouwerMatch` in `apps/site/src/fans/fjouwer.ts` kiest de wedstrijd en `closesAt` in `fjouwer-rules.ts` geeft het moment.
  `saveFjouwer` controleert de deadline bij het opslaan nog een keer, met de klok van de database voor een bekende aftrap.
- **Waarom:** een fan moet de vier niet meer kunnen veranderen als de wedstrijd begint.
  Bij een onbekend uur is het eerlijkst om vóór de dag zelf te sluiten, want dan kan niemand met kennis van de opstelling nog kiezen.
- **Alternatieven:** sluiten aan het eind van de dag van de wedstrijd, zoals de Prognose doet (te laat als de opstelling bekend is); een vaste tijd als 12.00 uur.
- **Let op:** de Prognose houdt een wedstrijd zonder uur open tot de dag voorbij is.
  Dat blijft zo; de twee spelen hebben elk hun eigen regel.
- **Later:** zie _Een tijd is overal "20:00", zonder "uur", uit één functie_ in `redactie/` (16 december 2026, #2169): de pagina schrijft "om 00:00", zonder "uur".
  Het moment waarop het spel sluit, blijft.
- **Later:** de onderdelen van Fans heten nu Foarsizzing (was Prognose), Útblinker (was Uitblinker), Fankwis (was Fantest) en Fan ’e tribune (was Van de tribune); zie _De onderdelen van Fans hebben Friese namen: Foarsizzing, Útblinker, Fjouwer, Fankwis en Fan ’e tribune_ en _De adressen van de onderdelen van Fans volgen hun Friese namen_.
