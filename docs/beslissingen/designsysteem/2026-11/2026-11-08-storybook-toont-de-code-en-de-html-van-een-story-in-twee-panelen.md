# Storybook toont de code en de HTML van een story, in twee panelen

- **Datum:** 8 november 2026
- **Besluit:** onder elke story staan de panelen Code (`parameters.docs.codePanel`, uit `@storybook/addon-docs`) en HTML (`@linus_janns/storybook-addon-html` 9.0.0, hetzelfde als het Amsterdam Design System).
  Het paneel Toegankelijkheid blijft het paneel dat opent.
- **Waarom:** de projecteigenaar wil bij elke story kunnen zien hoe het voorbeeld in elkaar zit en welke HTML eruit komt.
  Het paneel Code kost geen dependency.
  Het paneel HTML bestaat niet in Storybook zelf; deze add-on past bij Storybook 10.1.11 en hoger, heeft geen eigen dependencies en geen installatiescript, en wordt door het Amsterdam Design System gebruikt.
- **Licentie:** de add-on heeft de AGPL-3.0-of-later.
  De AGPL-3.0 staat in de bijlage van de EUPL-1.2 als licentie waarmee de EUPL compatibel is.
  De add-on draait alleen in Storybook en komt niet in de site.
- **Eigen keuzes bij het bouwen:**
  - de volgorde van de panelen volgt de volgorde van `addons` in `main.ts`: `addon-a11y` staat vóór `addon-docs`, zodat Toegankelijkheid, Code en HTML in die volgorde staan.
  - de decorator van de add-on staat niet in `main.ts` alleen: Storybook registreert hem alleen als `.storybook/preview.tsx` hem in `addons` zet, via `@linus_janns/storybook-addon-html/preview`.
  - `parameters.html.root` is `#storybook-root`, en een `transform` haalt de themawrapper van `withTheme` weg, die een story met een eigen thema omhult.
    Zo staat alleen de story zelf in het paneel.
- **Alternatieven:** alleen het paneel Code.
  Of het paneel Code pas aanzetten voor stories met een voorbeeld; dat vergeet je bij een nieuwe story.
  Of het paneel Code als eerste laten openen; de toegankelijkheidscontrole is wat elke story nodig heeft.
