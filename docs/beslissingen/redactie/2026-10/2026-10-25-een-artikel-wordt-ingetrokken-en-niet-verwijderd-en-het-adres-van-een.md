# Een artikel wordt ingetrokken en niet verwijderd, en het adres van een gepubliceerd artikel staat vast

- **Datum:** 25 oktober 2026
- **Besluit:** een artikel wordt ingetrokken en niet verwijderd: er is geen knop om te verwijderen.
  Intrekken maakt `published_at` leeg, dus het is weer een concept.
  Het adres (`slug`) van een artikel dat een `published_at` heeft, verandert niet.
  De server weigert het met een fout bij het veld, en het formulier toont het adres dan alleen-lezen.
  Wie het adres toch wil veranderen, trekt het artikel eerst in.
- **Waarom:** een gedeelde link mag niet kapotgaan, en "niets stil weggooien" geldt ook voor onze eigen teksten.
  Intrekken is te herstellen.
- **Alternatieven:** verwijderen met een bevestiging (permanent, geen spoor); het adres vrij laten bewerken (gedeelde links breken).
