# Resultaten telt de uitslagen ook per uur van de aftrap

- **Datum:** 16 december 2026
- **Besluit:** de kaart heeft naast de tabel per weekdag een tabel met een rij per uur van de aftrap in Nederlandse tijd, niet per dagdeel (#2155).
  Een aftrap om 14.00, 14.30 of 14.59 uur telt bij "14 uur".
  Een uur zonder wedstrijd heeft geen rij.
  - **Zonder aftraptijd:** zo'n wedstrijd telt in de tabel met de dagen bij "Alle tijden", en niet bij een gekozen uur of in de tabel met de uren.
    Een regel onder de tabel zegt dan van hoeveel wedstrijden we de aftraptijd niet kennen.
    Kennen we van geen enkele wedstrijd de aftraptijd, dan heeft de kaart alleen de dagen.
  - **De code:** de tellingen staan in `weekdays.ts` (`weekdaysOf` en `kickoffHoursOf`) en de kaart in `WeekdaysCard.tsx`.
- **Waarom:** een uur is precies en vraagt geen uitleg over waar een dagdeel begint.
  Een paar rijen met weinig wedstrijden zijn dat waard.
- **Alternatieven:** vier dagdelen (tot 14, 14 tot 18, 18 tot 20 en vanaf 20 uur); drie dagdelen (middag, vooravond en avond).
- **Later:** zie _Een tijd is overal "20:00", zonder "uur", uit één functie_ in `redactie/` (16 december 2026, #2169): de regel onder de tabel zegt "14:30 telt bij 14 uur", en bij een gekozen uur "tussen 14:00 en 15:00".
  "14 uur" blijft de naam van een uur.
