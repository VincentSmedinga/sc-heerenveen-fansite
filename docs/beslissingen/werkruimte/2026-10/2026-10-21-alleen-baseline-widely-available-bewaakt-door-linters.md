# Alleen Baseline 'widely available', bewaakt door linters

- **Datum:** 21 oktober 2026
- **Besluit:** in CSS en in JavaScript voor de browser gebruiken we alleen functies die Baseline 'widely available' zijn.
  Linters bewaken dat, en `pnpm lint` faalt erop.
  Stylelint controleert alle CSS.
  ESLint controleert de TypeScript van het designsysteem en van de site, behalve bestanden die alleen op de server of tijdens de bouw draaien.
- **Waarom:** zo'n functie werkt al minstens dertig maanden in alle grote browsers.
  Dan zijn er geen voorvoegsels of polyfills nodig, en werkt de site voor iedereen, ook met een oudere browser of een ouder apparaat.
  Een regel in de linter blijft gelden als niemand eraan denkt.
- **Gereedschap:** `stylelint-plugin-use-baseline` voor CSS en `eslint-plugin-baseline-js` voor JavaScript en TypeScript.
  Beide zijn MIT, hebben geen installatiescript en brengen de Baseline-gegevens zelf mee, dus ze doen geen verzoeken naar buiten.
  Een nieuwe versie van het package kan een functie 'widely available' maken; Renovate stelt die voor.
  De ESLint-regel draait met de typen van het project, zodat ook methoden zoals `screen.orientation.lock()` opvallen.
- **Alternatieven:** een lijst van doelbrowsers (browserslist), die een versie per browser vastlegt in plaats van per functie.
  Of ook functies toestaan die 'newly available' zijn; dat geeft nieuwere mogelijkheden, maar sluit bezoekers met oudere browsers uit.
  Voor CSS kan ook `css/use-baseline` van `@eslint/css`, maar dat is een tweede CSS-linter naast Stylelint voor één regel.
- **Later:** zie _De bouw weet welke browsers we ondersteunen: een `browserslist` gelijk aan Baseline 'widely available'_ in `site/` (7 november 2026): de site heeft toch een `browserslist`, als opdracht aan de bouw en niet als bewaking; de linters bewaken nog altijd wat we schrijven.
