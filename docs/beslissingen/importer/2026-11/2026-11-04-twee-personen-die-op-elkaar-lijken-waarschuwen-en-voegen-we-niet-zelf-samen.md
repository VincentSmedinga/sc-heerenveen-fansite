# Twee personen die op elkaar lijken waarschuwen, en voegen we niet zelf samen

- **Datum:** 4 november 2026
- **Besluit:** zijn twee titels zonder accenten, hoofdletters, streepjes, spaties en apostrofs gelijk, dan waarschuwt de import (`Persons:`) en voegt hij niets samen (#714).
  De toevoeging tussen haakjes telt mee: `Johnny Jansen (1952)` en `Johnny Jansen (1975)` lijken niet op elkaar.
  `pnpm run import:status` toont het aantal groepen, met de titels.
  Een lijst `personTitleAliases` in de importer zegt welke titels één persoon zijn als geen doorverwijzing het zegt.
  Er komt geen scherm in het beheer.
- **Waarom:** samenvoegen op een gelijke naam is een gok bij twee spelers met dezelfde naam.
  Een scherm voor een handvol gevallen kost meer dan het geeft, en de lijst in de code kan de Builder bijwerken zodra de waarschuwing iets laat zien.
- **Alternatieven:** automatisch samenvoegen op een gelijke naam (fout bij twee spelers met dezelfde naam).
  Een lijst in het beheer (een scherm en een werkwijze voor enkele gevallen).
- **Later:** sinds 10 november 2026 voegt de import de personen uit `personTitleAliases` wel samen, ook als beide al bestaan; zie _De import voegt de personen samen die de projecteigenaar als één persoon aanwees_.
  Een lijst `personsWhoDiffer` noemt de namen die op elkaar lijken en twee mensen zijn; zie _Jordy Bruijn en Jordy Buijs zijn twee personen_.
