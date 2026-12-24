# TypeScript 7.1 controleert de types, en de andere tools houden TypeScript 6

- **Datum:** 24 december 2026
- **Besluit:** we zetten beide versies naast elkaar, met twee aliassen in `package.json`.
  - `@typescript/native` is `typescript` 7.1.2 en levert de opdracht `tsc`.
  - `typescript` is `@typescript/typescript6` 6.0.2, dat TypeScript 6.0.3 meebrengt. De tools laden die.
  - Elk script met `tsc -b`, zoals `pnpm typecheck` en de build van de site, draait zonder de variabele `PWD`.
  - TypeScript 6 kan weg zodra typescript-eslint TypeScript 7.1 ondersteunt.
- **Waarom:** een volledige typecontrole duurt met 6 24,5 seconden en met 7.1 2,8 seconden, op een laptop met 10 kernen.
  Het geheugen daalt van ongeveer 3,0 naar 1,3 GB.
  TypeScript 7.1 heeft een nieuwe API voor tools, maar typescript-eslint gebruikt die nog niet.
  `PWD` valt weg omdat `tsc` 7.1.2 anders faalt als je de map via een snelkoppeling (symlink) opent.
  Het ziet dan twee paden voor dezelfde bestanden en controleert ze in het verkeerde project.
- **Nadeel:** twee compilers moeten de code goedkeuren: `tsc` met 7.1, en `next build`, lint en de editor met 6.
  Wie `tsc` zelf draait via zo'n snelkoppeling, kan valse fouten zien.
  Het is niet getest of Dependabot met de aliassen werkt, dus misschien werken we 7.x met de hand bij.
  `env -u` bestaat niet in de opdrachtprompt van Windows.
- **Alternatieven:**
  - Wachten tot typescript-eslint 7.1 ondersteunt en dan in één keer overstappen: dan missen we de winst nu.
  - `"typescript": "6.0.3"` laten staan naast `@typescript/native`: dan bieden beide een opdracht `tsc` aan.
  - De site `*.woff2` als `string` laten declareren tegen de fout via de snelkoppeling: dat verbergt alleen dit ene gevolg.
