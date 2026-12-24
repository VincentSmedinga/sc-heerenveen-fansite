# De Coordinator laat de Operator kleine updates van Dependabot samenvoegen

- **Datum:** 30 november 2026
- **Besluit:** de Coordinator is verantwoordelijk voor de pull requests van Dependabot en laat het uitvoerende werk aan de Operator.
  - De Operator voegt een pull request met alleen minor- en patch-updates samen, zonder reviewer, en volgt daarna de uitrol.
  - Voor een major-update maakt de Coordinator een issue en meldt hij dat aan de projecteigenaar.
  - De voorwaarden staan in `AGENTS.md`, onder _Dependabot updates_.
- **Waarom:** de projecteigenaar wil kleine updates niet zelf hoeven samenvoegen.
  Een major-update kan iets breken en vraagt een keuze.
  Eén verantwoordelijke voorkomt dat twee agents op elkaar wachten of hetzelfde doen.
  Samenvoegen en de uitrol volgen is uitvoerend werk, dat past bij de Operator.
- **Nadeel:** nieuwe code van anderen komt op `main` en op acceptatie zonder dat iemand de wijziging heeft gelezen.
  De controles in CI, de wachttijd van drie dagen en de voorwaarden beperken dat risico.
  De wachttijd geldt niet voor beveiligingsupdates.
  Het gebeurt alleen als er een sessie van de Coordinator loopt.
- **Alternatieven:** de projecteigenaar voegt alles zelf samen.
  De Coordinator en de Operator mogen het allebei op eigen initiatief; dan is niemand verantwoordelijk.
  De Coordinator voegt zelf samen; dat is uitvoerend werk op een duurder model.
  Of GitHub voegt automatisch samen met een workflow; dan controleert niemand de voorwaarden hierboven.
