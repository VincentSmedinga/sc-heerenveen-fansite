# De toegankelijkheidscontroles draaien op de gebouwde site, in de bestaande CI-job

- **Datum:** 22 oktober 2026
- **Besluit:** Playwright met axe draait in Chromium tegen de standalone build die ook de rooktest gebruikt, met een database met de seed.
  Het is een stap in de job "Lint, typecheck, test and build", na de rooktest.
  Elke pagina staat als één regel in de lijst in `apps/site/e2e/pages.spec.ts`, met het antwoord dat hij moet geven: 200, of 404 voor de pagina 'niet gevonden'.
  Een tikfout in een adres laat de test dus falen in plaats van stil de pagina 'niet gevonden' te toetsen.
- **Zo draait het:** CI geeft de map van de rooktest mee in `SITE_FOLDER`.
  Zonder die variabele zet `pnpm test:a11y` de laatste build zelf klaar in `.next/a11y`, zodat `pnpm build` en de database met de seed genoeg zijn.
  De reviewer kan `assemble` en de seed niet zelf draaien, maar `pnpm test:a11y` staat op zijn lijst.
  Zijn losse regel voor `pnpm exec playwright test` is daarom weggehaald: vanuit de root bestaat die opdracht niet.
- **Waarom:** we toetsen dezelfde pagina's die de host serveert.
  De build en de database zijn er in die job al.
  En de verplichte controle op `main` blijft dezelfde, dus de regels voor `main` veranderen niet.
- **Alternatieven:** een eigen job.
  Die staat apart in de lijst met controles, maar moet opnieuw bouwen of de build doorgeven, en moet als verplichte controle in de regels voor `main`.
  Of toetsen tegen `next dev`; dat is sneller, maar bezoekers krijgen een andere pagina.
  Of ook Firefox en WebKit; die kosten tijd, en axe vindt daar zelden iets anders.
- **Later:** de controles van de site worden sinds 26 oktober 2026 bij sommige pull requests overgeslagen; zie _CI slaat de controles van de site over bij wijzigingen die ze niet raken_.
- **Later:** sinds 31 oktober 2026 is het niet meer een stap in één job maar een eigen job in drie delen; zie _CI draait in parallelle jobs, met één afsluitende controle_.
  De controle die de regels voor `main` eisen is dezelfde gebleven.
- **Later:** sinds 20 december 2026 heeft die job vijf delen voor de tests van `chromium`; zie _CI draait de tests in vier delen en de e2e-tests in vijf_ in `werkwijze/`.
