# De Coordinator voegt samen wat klaar is

- **Datum:** 29 november 2026
- **Besluit:** de Coordinator mag een pull request met squash samenvoegen als het verslag van de reviewer zegt dat hij klaar is, alle controles zijn geslaagd, er geen meer loopt en de laatste commit de beoordeelde is.
  Een pull request die volgens `CONTRIBUTING.md` geen reviewer krijgt, mag na een controle van de gewijzigde bestanden, als de controles groen zijn.
  Niet onder deze goedkeuring vallen pull requests van buiten het project, die van Renovate en de release-pull request.
- **Later:** voor pull requests van Dependabot geldt een eigen goedkeuring (zie _De Coordinator laat de Operator kleine updates van Dependabot samenvoegen_).
  Die van Renovate blijven uitgesloten.
- **Waarom:** werk dat klaar is, wacht niet op de projecteigenaar.
  Wat van buiten komt of nieuwe code van anderen binnenhaalt, bekijkt de projecteigenaar zelf.
- **Alternatieven:** alleen pull requests zonder reviewer, of geen staande goedkeuring (beide laten klaar werk wachten).
- **Later:** zie _Na een verslag met "klaar" leest de Coordinator de herstelcommits, zonder tweede ronde_ en _De staande goedkeuring wacht niet op een ja over de verschillen_ (20 december 2026).
  De laatste commit hoeft niet meer de beoordeelde te zijn als de commits erna alleen bevindingen herstellen.
  De andere voorwaarden blijven.
- **Later:** zie _Een afhankelijk issue start op de branch van het eerste_ (20 december 2026): na een rebase zonder verschil in de eigen commits geldt het verslag ook voor de nieuwe head-commit.
