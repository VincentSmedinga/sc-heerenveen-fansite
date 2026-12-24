# Een Builder pusht en opent de pull request zonder akkoord

- **Datum:** 24 november 2026
- **Besluit:** als de laatste controle klaar is, pusht de Builder zelf en opent de pull request.
  Hij vraagt de projecteigenaar niet meer om een akkoord.
  De Builder meldt één keer dat de pull request open is, en alleen daarna als de projecteigenaar of de Coördinator iets moet beslissen.
  Wat blijft: niemand voegt een pull request samen behalve de projecteigenaar, of de Coördinator op zijn staande goedkeuring; een keuze die verandert wat bezoekers zien, gaat nog steeds eerst naar hem; een afwijking van het issue meldt de Builder in de beschrijving en aan de Coördinator.
- **Waarom:** drie Builders wachtten tegelijk op hetzelfde akkoord, en het werk lag stil terwijl de pull request toch pas bij het samenvoegen door de projecteigenaar wordt beoordeeld.
  De reviewer, CI en de regels voor `main` vangen wat een akkoord vooraf zou vangen.
- **Alternatieven:** het akkoord houden, maar alleen voor een afwijking van het issue; de projecteigenaar koos ervoor ook dan te pushen en de afwijking te melden.
  Een akkoord per push houden voor de Builders die de database of de importer raken: het blijft een wachtmoment.
