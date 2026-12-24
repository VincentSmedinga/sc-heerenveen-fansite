# Wie een doelpunt maakte volgt uit het team en de soort, en het formulier vraagt één vorm

- **Datum:** 2 november 2026
- **Besluit:** het formulier van een wedstrijd laat bij een doelpunt maar één veld zien voor de speler: de keuze uit de selectie, of het veld voor de naam van een andere speler (#615).
  - Maakte een speler van sc Heerenveen het doelpunt, dan is het de keuze uit de selectie.
    Dat is het geval als het team sc Heerenveen is en de soort gewoon of strafschop, of als het team de tegenstander is en de soort een eigen doelpunt.
  - Bij elk ander doelpunt is het het veld voor de naam.
  - Zolang er geen team is gekozen, staat de keuze uit de selectie.
  - De vorm die niet past, is verborgen en gaat niet mee met het formulier.
    Met JavaScript blijft wat erin stond een poos in het formulier, zodat een vergissing niet alles wist.
  - De server leest alleen de vorm die past en wist de andere, ook als hij toch binnenkomt.
    Zonder JavaScript past het formulier zich aan als de server het opnieuw maakt, dus na een knop.
  - De keuze heeft geen optie "Andere speler" meer.
- **Waarom:** de redacteur hoeft niet te kiezen welk veld bij het doelpunt hoort; het volgt uit wat hij al koos.
  De projecteigenaar koos dit boven de selectie verbergen zodra de tegenstander gekozen is, want een eigen doelpunt van de tegenstander is een speler van ons.
- **Nadeel:** zonder JavaScript staat het veld voor de naam pas in beeld als de server het formulier terugstuurt.
  Het geeft dan één fout, bij dat veld.
- **Alternatieven:** de selectie verbergen zodra het team de tegenstander is; dat verbergt haar bij een eigen doelpunt, dat een speler van ons maakt.
  Beide velden laten staan en een fout geven bij het veld dat niet past, zoals het was.
- **Later:** vervangt een zin van _Het formulier van een wedstrijd werkt zonder JavaScript, met één veld voor de speler_.
  Een veld dat niet past, geeft nu geen fout meer: de server wist het.
