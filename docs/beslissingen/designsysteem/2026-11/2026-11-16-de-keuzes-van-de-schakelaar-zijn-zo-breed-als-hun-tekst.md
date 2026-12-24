# De keuzes van de schakelaar zijn zo breed als hun tekst

- **Datum:** 16 november 2026
- **Besluit:** elke keuze van `SegmentedControl` en `SegmentedLinks` is zo breed als zijn label in dikke letters plus 0,75 rem aan weerskanten, en de baan is zo breed als alle keuzes samen (#1323).
  De baan wordt niet breder of smaller als een andere keuze gekozen wordt, want de dikke letters bepalen de breedte, zoals voorheen.
  Een schakelaar met drie keuzes is dus korter dan een met vijf.
  De knop volgt niet meer uit het aantal keuzes en de plaats van de gekozen keuze.
  Een kleine hulp in de component (`useSegmentedThumb`) meet de gekozen keuze en zet haar plaats en breedte op de groep.
  De knop schuift met een overgang op `translate` en `inline-size` in dezelfde duur en met dezelfde curve als eerst, en springt met `prefers-reduced-motion: reduce`.
  Zonder script, en in de HTML van de server, tekent de gekozen keuze de knop zelf met haar eigen `::before`, op dezelfde plek, zodat een link ook dan goed staat.
  De groep markeert zich met `data-placed` zodra de knop gemeten is; dan neemt de knop van de groep het over.
  Een keuze is nog steeds over de hele hoogte van de baan te raken.
- **Waarom:** naast de kop is de ruimte van de werkbalk smal, en gelijke breedtes maken een schakelaar met drie keuzes even breed als een met vijf, terwijl de breedte van de langste keuze het enige is dat de keuzes werkelijk nodig hebben.
- **Alternatieven:** gelijke breedtes houden en de letters verkleinen (nu 13 pixels bij vijf keuzes, wat de leesbaarheid kost voor alle schakelaars); een schakelaar die op een smalle plek een keuzelijst wordt (een tweede bediening voor dezelfde keuze); de knop plaatsen met CSS anchor positioning (nog niet in elke browser, en een overgang tussen ankers is niet overal te zien); een knop als eigen element per keuze, die niet schuift.
