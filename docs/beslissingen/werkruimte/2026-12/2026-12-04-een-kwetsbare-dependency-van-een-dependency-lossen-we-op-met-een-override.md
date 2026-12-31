# Een kwetsbare dependency van een dependency lossen we op met een override

- **Datum:** 4 december 2026
- **Besluit:** een kwetsbare dependency van een dependency die Dependabot niet zelf kan bijwerken, lossen we op met een override in `pnpm-workspace.yaml`, op een exacte versie.
  Boven elke override staat waarom hij er is en wanneer hij weg mag.
  We kiezen de kleinste sprong die de kwetsbare versie uit het lockfile haalt.
  - De plugin `@joshwooding/vite-plugin-react-docgen-typescript` onder `@storybook/react-vite` gaat naar 0.9.1.
    Die gebruikt `tinyglobby` in plaats van `glob`, zodat `glob` 13.0.7 en `minimatch` 10.2.6 verdwijnen (meldingen 3, 4 en 5).
  - `esbuild` onder `@esbuild-kit/core-utils` gaat naar 0.25.12, de versie die `drizzle-kit` zelf al gebruikt (melding 1).
- **Waarom:** Dependabot faalt op deze meldingen omdat het pakket erboven een oude versie vastzet.
  Een override is een paar regels, en de builds en checks laten zien of hij werkt.
  Een opmerking met de voorwaarde zorgt dat hij niet blijft staan als hij niet meer nodig is.
- **Alternatieven:** wachten op Storybook 11 en `drizzle-kit` 1.0.
  Storybook 11 verscheen op 1 december 2026 en is een major-update; `drizzle-kit` 1.0 is nog niet stabiel.
  Of de meldingen wegklikken, omdat de kwetsbare code bij ons niet wordt geladen.
  Dat klopt, maar dan blijven de oude versies in het lockfile staan, en een volgende melding over dezelfde pakketten komt weer.
  Voor `glob`: `glob` 14 onder de plugin 0.7.0 zetten.
  Dat is een major-update buiten wat de plugin vraagt, terwijl plugin 0.9.1 `glob` helemaal niet meer gebruikt.
- **Later:** de override voor `@joshwooding/vite-plugin-react-docgen-typescript` is weg sinds Storybook 11 (7 december 2026).
  `@storybook/react-vite` 11 haalt de props met de TypeScript-compiler op en heeft de plugin niet meer nodig.
- **Later:** zie _Past de goede versie binnen de reeks, dan werken we alleen het lockfile bij_.
  De override blijft voor een reeks die de goede versie tegenhoudt.
