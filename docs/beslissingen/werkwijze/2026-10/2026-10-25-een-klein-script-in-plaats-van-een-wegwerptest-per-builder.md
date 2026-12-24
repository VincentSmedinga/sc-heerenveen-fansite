# Een klein script in plaats van een wegwerptest per Builder

- **Datum:** 25 oktober 2026
- **Besluit:** `pnpm screenshots` maakt de plaatjes met de Playwright die er al staat, voor een lijst met paden of stories.
  Het start geen server en voegt geen dependency toe.
- **Waarom:** anders schrijft elke Builder zijn eigen wegwerptest, met elk eigen breedtes en bestandsnamen, en vergeet hij de breedte of kiest hij donker zonder reden.
- **Alternatieven:** alleen beschrijven in `AGENTS.md`, zoals het andere project; dat is minder code, maar elke Builder bedenkt de test opnieuw.
- **Later:** sinds 24 november 2026 vraagt de Builder voor de eerste push ook geen akkoord meer (zie _Een Builder pusht en opent de pull request zonder akkoord_); het punt Go-ahead in `AGENTS.md` heet nu _Push and merge_, en de plaatjes blijven zonder tweede toestemming.
