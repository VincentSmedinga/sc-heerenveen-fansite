# De Operator start imports en de release-pull request zelf

- **Datum:** 29 november 2026
- **Besluit:** de Operator volgt de deploys, kijkt na op acceptatie, start daar de imports die een wijziging nodig heeft en draait `pnpm release`.
  De regels voor de pagina Updates en het samenvoegen van de release blijven bij de projecteigenaar.
  Verwijderen en terugzetten van gegevens en alles op productie vragen eerst toestemming.
- **Waarom:** deze stappen op acceptatie zijn herhaalbaar, en wachten op toestemming kost alleen tijd.
- **Alternatieven:** bij elke stap vragen, of de import van de oude site en de release uitzonderen.
- **Later:** sinds 1 januari 2027 volgt de Operator ook de deploys van productie en kijkt daar de geraakte pagina's na; een deploy met de hand, `PRODUCTIE_DEPLOYS` en een import op productie vragen eerst toestemming (zie _Wat op `main` door de controles komt, gaat vanzelf naar productie_).
