# Het logboek van het beheer heeft ook regels van de import, zonder account

- **Datum:** 1 november 2026
- **Besluit:** `audit_log.user_id` mag leeg zijn: een lege waarde is "de import" (#272).
  `recordAction` verhuist naar het databasepakket (`@fansite/db/audit-log`), zodat de site en de importer dezelfde ene functie gebruiken.
  `apps/site/src/beheer/audit-log.ts` geeft hem alleen door.
  Het logboek krijgt vier acties: `match.edit` (een invoer), `match.undo` (de invoer weggehaald), `match.caught-up` en `match.differs` (de laatste twee schrijft alleen de import).
  Een nieuwe kolom `detail` (hoogstens 1000 tekens, langer wordt met een beletselteken afgekapt) zegt wat veranderde: het onderdeel met de waarde ervoor en erna.
  `item_id` is bij een `match.`-actie het nummer van de wedstrijd.
- **Waarom:** de import is geen account, en elke invoer, elke wijziging en elk automatisch weghalen of overnemen moet in hetzelfde logboek staan, met wie of "de import".
  Eén functie houdt de afspraak "alleen toevoegen" op één plek.
- **Wat erin staat:** de import schrijft de reden en het detail in het Nederlands, want een redacteur leest ze.
  De waarschuwing in `match_imports` blijft Engels, zoals de rest van wat de import logt.
- **Later:** vult _Het logboek van het beheer krijgt één schrijffunctie, en alleen toevoegen_ aan: de functie staat nu in `packages/db/src/audit-log.ts`, heeft vijf velden in plaats van vier, `user_id` mag leeg zijn, en `audit-log.test.ts` kijkt naar dat bestand.
- **Alternatieven:** een account "de import" in `admin_users` (een rij met een adres dat nooit inlogt, die `admin:revoke` en de lijst met accounts moeten kennen); een vast nummer 0 zonder foreign key (een nummer dat geen account is, en een rij die naar niets wijst); een eigen tabel voor het logboek van de import (twee plekken om te lezen als een redacteur wil weten wat er met een wedstrijd gebeurde).
