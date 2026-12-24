# De knop van de schakelaar schuift in de langste duur, en de letters gaan mee

- **Datum:** 4 november 2026
- **Besluit:** de knop van `SegmentedControl` en `SegmentedLinks` schuift in `--hf-motion-duration-medium` (0,4 seconde) in plaats van `-short` (0,2 seconde), en de letters van de gekozen keuze gaan in dezelfde duur over van gewone naar dikke letters (`font-weight`).
  De kleur van de tekst houdt de korte duur, zodat het aanwijzen met de muis niet achterloopt.
  Dezelfde duur geldt voor de overgang tussen pagina's zonder JavaScript.
  Bij minder beweging zijn de duren 0 s, dus de knop en de letters springen.
- **Waarom:** met JavaScript wisselt de schakelaar nu meteen (zie _De schakelaars wisselen met JavaScript in de pagina, en de links blijven de terugval_ in `site/`), en bij 0,2 seconde was het schuiven nauwelijks te zien.
  De projecteigenaar koos 0,4 seconde na het uitproberen.
  De letters die meegaan, maken de wissel rustiger: het dikker worden springt niet meer.
- **Let op:** een overgang van het lettergewicht is een uitzondering op "wat nooit beweegt".
  Het kan hier omdat het lettertype variabel is (Atkinson Hyperlegible Next, 200 tot 800) en omdat een onzichtbaar exemplaar in dik de baan even breed houdt: de baan en de keuzes verschuiven niet, alleen de letters binnen hun keuze.
  Een lettertype dat niet variabel is, springt tussen de twee gewichten.
- **Alternatieven:** de duur laten staan (de knop schuift te snel om te zien); een eigen duur tussen 0,2 en 0,4 seconde (een token erbij voor één onderdeel); alleen de knop langzamer en de letters meteen (de letters springen terwijl de knop nog onderweg is).
- **Later:** vult _Beweging heeft vaste duren en curves, en valt bij minder beweging op één plek weg_ aan: de knop van de schakelaar is de tweede die de langste duur krijgt, en het lettergewicht van de gekozen keuze is een tweede uitzondering op "alleen kleur, doorzichtigheid en transformatie bewegen".
