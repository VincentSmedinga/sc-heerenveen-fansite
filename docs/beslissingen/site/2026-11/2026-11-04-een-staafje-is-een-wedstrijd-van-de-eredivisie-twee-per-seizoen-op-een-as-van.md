# Een staafje is een wedstrijd van de Eredivisie, twee per seizoen, op een as van seizoenen

- **Datum:** 4 november 2026
- **Besluit:** de kaart "Resultaten sinds <jaar>" op de pagina van een club telt alleen de Eredivisie en geeft elk seizoen twee plekken: de eerste en de tweede gespeelde wedstrijd tegen de club, op datum (`timelineOf` in `src/opponents.ts`, #718).
  De as loopt van het eerste seizoen waarvan we wedstrijden hebben tot het seizoen van nu, met een label (de laatste twee cijfers van het beginjaar) onder het eerste jaar en daarna elke vijf jaar.
  De kaart volgt de schakelaar niet.
  Hij staat in de zijkolom direct onder "Onze uitslagen tegen …", op het witte vlak: het zachte vlak erboven en het warme eronder zijn dan niet gelijk aan het zijne.
- **Waarom:** twee wedstrijden per seizoen zijn de vaste maat van de competitie, dus "twee staafjes per jaar" klopt altijd.
  Plaatsen op de kalenderdatum werkt niet: in 14 combinaties van club en seizoen vallen beide wedstrijden in hetzelfde halfjaar (AZ in 2013/14: augustus en december), en dan botsen de staafjes.
  Een beker- of play-offwedstrijd heeft geen vaste plek in een jaar en past niet in twee plekken.
  Een label elke vijf jaar vanaf het eerste jaar houdt de as leesbaar op een telefoon.
- **Alternatieven:** per halfjaar op de datum van de wedstrijd (botst); de schakelaar volgen met een regel voor een derde en vierde wedstrijd in een seizoen (de grafiek kan ze niet tonen); een label op de veelvouden van vijf in plaats van vanaf het eerste jaar (dat eerste jaar heeft dan soms geen label).
- **Later:** de kaart onder deze, nu Uitslagen geteld, is sinds 25 december 2026 zacht en niet meer warm (#2597).
