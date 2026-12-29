# Een link naar een kleine wedstrijdpagina zegt "wedstrijd" en niet "verslag"

- **Datum:** 27 december 2026
- **Besluit:** de verborgen tekst van de link zegt "wedstrijd" met de datum (#2744).
  Zichtbaar verandert er niets.
  De lijst met adressen draagt de wedstrijden zonder verslag mee (`withoutReport`), zodat een lijst de database niet vaker leest.
- **Waarom:** "verslag" belooft iets wat er niet is.
- **Alternatieven:** "verslag" houden; "uitslag" zeggen; per regel navragen of er een verslag is.
- **Later:** zie _De gegevens van een wedstrijd heten wedstrijdgegevens, een link ernaar zegt wedstrijd en het deel van het formulier heet Details_.
  Elke link naar een gespeelde wedstrijd zegt nu "wedstrijd", en de lijsten dragen `withoutReport` niet meer mee.
