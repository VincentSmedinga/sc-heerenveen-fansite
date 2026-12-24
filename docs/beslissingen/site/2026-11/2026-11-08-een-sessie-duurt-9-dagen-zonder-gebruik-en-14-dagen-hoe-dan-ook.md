# Een sessie duurt 9 dagen zonder gebruik en 14 dagen hoe dan ook

- **Datum:** 8 november 2026
- **Besluit:** de grens voor gebruik gaat van 12 uur naar 9 dagen, en de absolute grens van 7 naar 14 dagen.
  Het cookie krijgt `Max-Age` van 14 dagen en houdt de andere eigenschappen: `HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/beheer`.
  Elk verzoek verlengt alleen de 9 dagen (`last_seen_at`); `created_at` verandert nooit, dus verlengen kan een sessie niet voorbij de 14 dagen rekken, ook niet met een gestolen token.
  Het cookie wordt niet vernieuwd, dus het browserdeel loopt gelijk met de absolute grens, en de server beslist.
  Uitloggen verwijdert de rij en het cookie, zoals eerst.
- **Waarom:** de redactie werkt rond wedstrijden, van een vrijdag tot een zondag, en 12 uur is dan te kort.
  Het cookie blijft een functioneel cookie voor redacteuren, en de server kan elke sessie beëindigen.
  De prijs is dat een gestolen telefoon langer ingelogd blijft.
- **Alternatieven:** 14 dagen zonder gebruik en 30 hoe dan ook (langer risico voor weinig winst); alles laten zoals het is (blijft vaak inloggen).
- **Later:** vervangt de 12 uur en 7 dagen uit _Een link en een sessie bewaren we als SHA-256, in de database_.
