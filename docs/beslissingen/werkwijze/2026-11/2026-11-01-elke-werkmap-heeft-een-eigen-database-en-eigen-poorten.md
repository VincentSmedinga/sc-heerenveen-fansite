# Elke werkmap heeft een eigen database en eigen poorten

- **Datum:** 1 november 2026
- **Besluit:** elke worktree krijgt een eigen database op de gedeelde MariaDB en een eigen blok poorten, afgeleid van de naam van de map.
  De database heet `fansite_<naam van de map>`, in kleine letters, cijfers en onderstrepingstekens.
  Het blok heeft zes poorten: de site, Storybook, de rooktest, de site van de toegankelijkheidscontroles, diezelfde site zonder database en de nepmailserver.
  Elke werkmap heeft een eigen blok van acht poorten tussen 24000 en 27999.
  Hetzelfde geldt voor de tests: hun tijdelijke databases heten `fansite_test_<naam van de map>_<hex>`, en die van de rooktest `fansite_smoke_<naam van de map>_<hex>`.
  Een gewone checkout, een map die geen worktree is en CI houden 3000, 6006, 3123, 3124, 3125, 2525 en `fansite`.
  Een variabele die je zelf zet, wint van de afgeleide waarde, en een databasenaam anders dan `fansite` in `DATABASE_URL` blijft zoals hij is.
  `WORKTREE_NAME` in de omgeving kiest een andere naam; een lege waarde zet het uit.
- **Hoe:** `scripts/worktree-env.js` rekent de waarden uit en start de opdracht ermee.
  De scripts `dev`, `storybook`, `smoke`, `test:a11y` en `test` van de site, het designsysteem, `@fansite/db` en de importer lopen erdoor.
  `--database` maakt de database de eerste keer aan en draait de migraties, en `--seed` zet er ook de seed in; `pnpm dev` doet dat, en `pnpm test:a11y` niet, want CI seedt voor die controles ook niets.
  `pnpm worktree:db:drop` haalt hem weg, en alleen een naam die met `fansite_` begint.
  Is een poort uit het blok bezet, dan stopt de opdracht met een melding die de poort en de worktree noemt, en kiest hij niet stilletjes een andere.
  De poorten hangen af van de naam van de map: twee mappen kunnen toevallig hetzelfde blok krijgen (zo'n 0,2 procent per paar).
  De melding zegt dan welke poort bezet is, en `SITE_PORT` en de andere variabelen zetten een andere.
- **Waarom:** sessies die naast elkaar werken, botsten op wat ze delen.
  De tests van `packages/db` faalden als twee sessies ze tegelijk draaiden, `pnpm test:a11y` faalde op de poort van de nepmailserver die een andere sessie vasthield, en Storybook, de site en de e2e-tests hebben vaste poorten.
  De lokale database `fansite` heeft bovendien de echte import, en liet daardoor e2e-tests falen die een lege database verwachten.
  Een naam uit de map is stabiel: dezelfde map geeft elke keer dezelfde waarden, zodat je ze kunt onthouden en een draaiende server terugvindt.
- **Let op:** de projecteigenaar besloot op 31 oktober 2026 ook dat er hoogstens twee Builders tegelijk werken.
  De laptop liep warm (belasting boven de 20 bij vijf sessies, plus de Docker-VM), en eigen poorten maken sessies niet zuiniger.
  Dat is het werk van de Coordinator en geen onderdeel van deze beslissing.
  De MCP-server van Storybook in `.mcp.json` blijft op poort 6006: die is van de checkout met de standaardpoorten.
  De Storybook van een worktree draait op zijn eigen poort, en `pnpm worktree:env` zegt welke.
  De database `fansite` en de databases die sessies al met de hand maakten, blijven ongemoeid.
- **Alternatieven:** een eigen MariaDB-server per werkmap; dat scheidt alles, maar kost een Docker-container en geheugen per sessie, op een computer die al warm loopt.
  Of een vaste lijst van werkmappen met nummers; dat botst niet, maar elke nieuwe werkmap moet erin, en dat vergeet een agent.
  Of de poort laten kiezen door het systeem (poort 0); dan weet niemand welke poort een server heeft, en `.mcp.json` en de afspraken in `AGENTS.md` kunnen er niet naar verwijzen.
  Of niets doen en sessies laten wachten; dat is wat misging.
- **Later:** een eigen server per werkmap, als de botsingen blijven; of de poorten laten kiezen door een bestand in de werkmap als twee namen vaak hetzelfde blok krijgen.
- **Later:** sinds 10 november 2026 weigert het script een werkmap die op `fansite_acc` zou uitkomen: die database heeft de kopie van acceptatie; zie _De kopie heet `fansite_acc`, en geen werkmap mag die naam krijgen_ in `hosting-en-data/`.
- **Later:** zie _De Coördinator plant Builders op de belasting van de computer_ (22 november 2026): de grens van twee Builders is vervangen door een regel op de belasting.
