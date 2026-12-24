# De aftrap staat in UTC en mag ontbreken

- **Datum:** 25 oktober 2026
- **Besluit:** de aftrap is een tijdstip in UTC dat mag ontbreken.
  Zonder tijd staat er het weekend of de datum zoals Wikipedia die geeft (`date_text`), en de eerste dag in `match_date`, zodat het programma op volgorde blijft.
  Een bezoeker ziet altijd Nederlandse tijd.
- **Waarom:** de KNVB maakt de data en tijden van speelronde 22 tot en met 32 pas op 22 december 2026 bekend.
  Alle tijden slaan we in UTC op, zoals de rest van de database.
- **Alternatieven:** een geschatte tijd tonen (geeft supporters een verkeerde tijd).
  Die wedstrijden niet tonen tot de tijd er is.
