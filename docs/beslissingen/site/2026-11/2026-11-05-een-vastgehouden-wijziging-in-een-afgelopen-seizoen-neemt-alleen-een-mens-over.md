# Een vastgehouden wijziging in een afgelopen seizoen neemt alleen een mens over

- **Datum:** 5 november 2026
- **Besluit:** er komt geen geplande import die een afgelopen seizoen opnieuw leest, zodat de zeven dagen daar werken.
  Het scherm zegt bij zo'n wijziging dat er zonder besluit niets verandert, en de kaart "Te doen" zorgt dat een beheerder haar ziet.
  Een seizoen is afgelopen als het vóór het seizoen van vandaag ligt (`describeWithoutDecision`).
- **Waarom:** een afgelopen seizoen verandert niet meer, en wat Wikipedia daar nog wijzigt is verdacht.
  Een extra opdracht op de host kost werk en opent het seizoen voor bewerkingen zonder dat iemand kijkt; het scherm maakt het besluit goedkoop.
- **Alternatieven:** een geplande opdracht die afgelopen seizoenen met een vastgehouden wijziging opnieuw leest (verworpen: een cron-opdracht en een extra import erbij, en een vandaal kan wachten).
  Wachten tot iemand `pnpm run import:season` draait, de gang van zaken tot nu toe (verworpen: niemand ziet de wijziging).
- **Later:** zie _Het seizoen dat net voorbij is, wordt tot 1 september nog elke week gelezen_ in `importer/` (9 november 2026): voor het seizoen dat net voorbij is komt er toch een geplande lezing, één keer per week in juli en augustus, in de bestaande run van cron.
  Daar werken de zeven dagen dus weer, en een wijziging die een week blijft staan neemt de import over.
  Voor elk ouder seizoen, en vanaf 1 september ook voor dit seizoen, blijft dit besluit gelden.
  Het scherm zegt in die twee maanden nog dat er zonder besluit niets verandert (`describeWithoutDecision`); dat is nog niet aangepast.
- **Later:** zie _In een seizoen dat voorbij is wint Wikipedia niet vanzelf van de redactie_ in `importer/` (10 november 2026): de lezing van elke week in juli en augustus neemt een wijziging die wacht niet meer over.
  Dit besluit geldt dus weer voor elk seizoen dat voorbij is, en het scherm klopt ook in die twee maanden.
  Het scherm zegt nu "Het seizoen is voorbij of bijna voorbij, dus de import neemt dit niet vanzelf over", want de import leest het seizoen in die maanden wel.
