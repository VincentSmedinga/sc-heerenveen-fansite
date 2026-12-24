# De pagina Wat is er nieuw heet Updates, op `/updates`

- **Datum:** 24 oktober 2026
- **Besluit:** de pagina Wat is er nieuw heet Updates, in de kop, de titel, de link in de footer en de titel van de feed.
  Het adres wordt `/updates` en dat van de feed `/updates/feed.xml`.
  `next.config.ts` verwijst `/wat-is-er-nieuw` en `/wat-is-er-nieuw/feed.xml` blijvend door (308) naar de nieuwe adressen.
  In de code heet het onderdeel nu ook `updates`.
- **Waarom:** de projecteigenaar wil de kortere naam.
  Een adres dat bij de naam past, is makkelijker te onthouden en te delen.
  De site is nog jong, dus een doorverwijzing kost weinig en geen oude link of feedlezer breekt.
- **Alternatieven:** alleen de naam veranderen en het adres laten staan; dan past het adres niet bij de naam.
  Of de oude adressen zonder doorverwijzing weghalen; dan breken links en feedlezers.
- **Let op:** de link van elke versie in de feed is ook de `guid`, en die verandert mee (`/updates#versie-0.1.0`).
  Een feedlezer die de oude feed volgt, kan de versies daarom één keer als nieuw tonen.
  De regel voor versie 0.1.0 in `release-notes.ts` noemt de pagina nu Updates.
  De oude naam blijft staan in de eerdere beslissingen hierboven en in de geschiedenis van `CHANGELOG.md`.
